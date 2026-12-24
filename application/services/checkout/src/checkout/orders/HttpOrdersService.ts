/**
 * Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
 * SPDX-License-Identifier: MIT-0
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this
 * software and associated documentation files (the "Software"), to deal in the Software
 * without restriction, including without limitation the rights to use, copy, modify,
 * merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
 * INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
 * PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
 * HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
 * OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
 * SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

import {
  BadGatewayException,
  GatewayTimeoutException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Checkout } from '../models/Checkout';
import { ExistingOrder, Order, OrdersApi } from '../../clients/orders/api';
import { CircuitBreaker } from './CircuitBreaker';
import { IOrdersService } from './IOrdersService';

const FIRST_RETRY_WAIT_MS = 200;

interface CallError {
  name?: string;
  message?: string;
  statusCode?: number;
  cause?: { code?: string };
}

export interface OrdersCallSettings {
  timeoutMs: number;
  maxAttempts: number;
  breakerFailures: number;
  breakerOpenMs: number;
}

export class HttpOrdersService implements IOrdersService {
  private readonly logger = new Logger(HttpOrdersService.name);
  private readonly breaker: CircuitBreaker;
  private ordersApi: OrdersApi;

  constructor(
    endpoint: string,
    private readonly settings: OrdersCallSettings,
  ) {
    this.breaker = new CircuitBreaker(
      settings.breakerFailures,
      settings.breakerOpenMs,
    );
    this.ordersApi = new OrdersApi(endpoint);
    // Each request gets its own timer, covering the connection and the reply.
    this.ordersApi.addInterceptor((options) => {
      options.signal = AbortSignal.timeout(this.settings.timeoutMs);
    });
  }

  async create(checkout: Checkout): Promise<ExistingOrder> {
    // Built first, so a bad checkout never counts as a failure of orders
    const request = this.toOrder(checkout);
    // Without a key, a repeat could create a second order, so try only once.
    const attempts = checkout.idempotencyKey ? this.settings.maxAttempts : 1;

    for (let attempt = 1; ; attempt++) {
      if (!this.breaker.allowsCall()) {
        this.logger.warn('circuit open, orders not called');
        throw new ServiceUnavailableException(
          'Orders is unavailable. Please try again shortly.',
        );
      }

      try {
        const order = await this.send(request, checkout.idempotencyKey);
        this.breaker.succeeded();
        return order;
      } catch (error) {
        const temporary = this.isTemporary(error);
        if (temporary) {
          this.breaker.failed();
        } else {
          // Orders answered, so it is available. It refused this request.
          this.breaker.succeeded();
        }

        const failure = this.toHttpException(error, attempt);
        if (!temporary || attempt >= attempts) {
          throw failure;
        }
        await this.waitBeforeRetry(attempt);
      }
    }
  }

  private toOrder(checkout: Checkout): Order {
    return {
      shippingAddress: {
        firstName: checkout.shippingAddress.firstName,
        lastName: checkout.shippingAddress.lastName,
        email: checkout.shippingAddress.email,
        address1: checkout.shippingAddress.address1,
        address2: checkout.shippingAddress.address2,
        city: checkout.shippingAddress.city,
        zipCode: checkout.shippingAddress.zip,
        state: checkout.shippingAddress.state,
      },
      items: checkout.items,
    };
  }

  private async send(request: Order, key?: string): Promise<ExistingOrder> {
    const headers: { [name: string]: string } = {};
    if (key) {
      headers['Idempotency-Key'] = key;
    }

    const reply = await this.ordersApi.createOrder(request, { headers });
    return reply.body;
  }

  // Timeouts and connection errors have no status code
  private isTemporary(error: CallError): boolean {
    return error?.statusCode === undefined || error.statusCode >= 500;
  }

  // Waits grow each time. The random part stops many callers retrying together.
  private waitBeforeRetry(attempt: number): Promise<void> {
    const longest = FIRST_RETRY_WAIT_MS * 2 ** (attempt - 1);
    const wait = longest / 2 + Math.random() * (longest / 2);
    return new Promise((resolve) => setTimeout(resolve, wait));
  }

  private toHttpException(error: CallError, attempt: number) {
    if (error?.name === 'TimeoutError') {
      this.logger.warn(
        `attempt ${attempt}: orders did not answer within ${this.settings.timeoutMs}ms`,
      );
      // The order may still be saved, so do not claim that it failed.
      return new GatewayTimeoutException(
        'Orders did not answer in time. The order may or may not exist.',
      );
    }

    const reason = error?.statusCode ?? error?.cause?.code ?? error?.message;
    this.logger.warn(`attempt ${attempt}: orders call failed: ${reason}`);
    return new BadGatewayException('Orders could not process the request.');
  }
}
