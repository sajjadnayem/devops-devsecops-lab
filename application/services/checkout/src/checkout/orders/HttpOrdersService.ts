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
} from '@nestjs/common';
import { Checkout } from '../models/Checkout';
import { ExistingOrder, OrdersApi } from '../../clients/orders/api';
import { IOrdersService } from './IOrdersService';

export class HttpOrdersService implements IOrdersService {
  private readonly logger = new Logger(HttpOrdersService.name);
  private ordersApi: OrdersApi;

  constructor(
    endpoint: string,
    private readonly timeoutMs: number,
  ) {
    this.ordersApi = new OrdersApi(endpoint);
    // Each request gets its own timer, covering the connection and the reply.
    this.ordersApi.addInterceptor((options) => {
      options.signal = AbortSignal.timeout(this.timeoutMs);
    });
  }

  async create(checkout: Checkout): Promise<ExistingOrder> {
    const headers: { [name: string]: string } = {};
    if (checkout.idempotencyKey) {
      headers['Idempotency-Key'] = checkout.idempotencyKey;
    }

    return this.ordersApi
      .createOrder(
        {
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
        },
        { headers },
      )
      .then((value) => {
        return value.body;
      })
      .catch((error) => {
        throw this.toHttpException(error);
      });
  }

  private toHttpException(error: any) {
    if (error?.name === 'TimeoutError') {
      this.logger.warn(`orders did not answer within ${this.timeoutMs}ms`);
      // The order may still be saved, so do not claim that it failed.
      return new GatewayTimeoutException(
        'Orders did not answer in time. The order may or may not exist.',
      );
    }

    const reason = error?.statusCode ?? error?.cause?.code ?? error?.message;
    this.logger.warn(`orders call failed: ${reason}`);
    return new BadGatewayException('Orders could not process the request.');
  }
}
