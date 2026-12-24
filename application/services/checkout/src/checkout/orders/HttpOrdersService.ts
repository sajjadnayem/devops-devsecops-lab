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

import { Checkout } from '../models/Checkout';
import { ExistingOrder, Order, OrdersApi } from '../../clients/orders/api';
import { CallSettings, ResilientClient } from '../../common/ResilientClient';
import { requestIdHeader } from '../../common/request-context';
import { IOrdersService } from './IOrdersService';

export class HttpOrdersService implements IOrdersService {
  private readonly client: ResilientClient;
  private ordersApi: OrdersApi;

  constructor(endpoint: string, settings: CallSettings) {
    this.client = new ResilientClient('orders', settings);
    this.ordersApi = new OrdersApi(endpoint);
    // Each request gets its own timer, covering the connection and the reply.
    this.ordersApi.addInterceptor((options) => {
      options.signal = AbortSignal.timeout(settings.timeoutMs);
      Object.assign(options.headers, requestIdHeader());
    });
  }

  async create(checkout: Checkout): Promise<ExistingOrder> {
    // Built first, so a bad checkout never counts as a failure of orders
    const request = this.toOrder(checkout);
    const key = checkout.idempotencyKey;
    const headers: Record<string, string> = key
      ? { 'Idempotency-Key': key }
      : {};

    // Without a key, a repeat could create a second order, so try only once.
    const reply = await this.client.call(
      () => this.ordersApi.createOrder(request, { headers }),
      !!key,
    );
    return reply.body;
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
      items: checkout.items.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        unitCost: item.price,
        totalCost: item.totalCost,
      })),
    };
  }
}
