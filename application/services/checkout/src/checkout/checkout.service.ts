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

import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Checkout } from './models/Checkout';
import { CheckoutRequest } from './models/CheckoutRequest';
import { ExistingOrder } from '../clients/orders/api';
import { IOrdersService } from './orders/IOrdersService';
import { serialize, deserialize } from 'class-transformer';
import { CheckoutSubmitted } from './models/CheckoutSubmitted';
import { IShippingService } from './shipping';
import { ICheckoutRepository } from './repositories';
import { Item } from './models/Item';
import { ShippingRates } from './models/ShippingRates';
import { FeatureFlags } from '../common/FeatureFlags';
import { RefusedException } from '../common/ResilientClient';
import { PriceService } from './catalog/PriceService';
import { WalletService } from './wallet/WalletService';

@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);

  constructor(
    @Inject('CheckoutRepository')
    private checkoutRepository: ICheckoutRepository,
    @Inject('OrdersService') private ordersService: IOrdersService,
    @Inject('ShippingService') private shippingService: IShippingService,
    @Inject('WalletService') private walletService: WalletService | null,
    @Inject('PriceService') private priceService: PriceService | null,
    private features: FeatureFlags,
  ) {}

  async get(customerId: string): Promise<Checkout> {
    const json = await this.checkoutRepository.get(customerId);

    if (!json) {
      return null;
    }

    return deserialize(Checkout, json);
  }

  async update(
    customerId: string,
    request: CheckoutRequest,
  ): Promise<Checkout> {
    const prices = await this.realPrices(request);
    let subtotal = 0;

    const items: Item[] = request.items.map((item) => {
      const price = prices.get(item.id) ?? item.price;
      const totalCost = price * item.quantity;
      subtotal += totalCost;

      return {
        ...item,
        price,
        totalCost,
      };
    });

    const tax = request.shippingAddress ? 5 : -1; // Hardcoded $10 tax for now
    const effectiveTax = tax == -1 ? 0 : tax;

    let shipping = -1;
    let shippingRates: ShippingRates = null;

    if (request.shippingAddress) {
      shippingRates = await this.shippingService.getShippingRates(request);

      if (shippingRates) {
        if (await this.features.isOn('free-shipping')) {
          shippingRates.rates.forEach((rate) => (rate.amount = 0));
        }
        for (let i = 0; i < shippingRates.rates.length; i++) {
          if (shippingRates.rates[i].token == request.deliveryOptionToken) {
            shipping = shippingRates.rates[i].amount;
          }
        }
      }
    }

    const effectiveShipping = shipping == -1 ? 0 : shipping;

    const checkout: Checkout = {
      shippingRates,
      shippingAddress: request.shippingAddress,
      deliveryOptionToken: request.deliveryOptionToken,
      items,
      idempotencyKey: randomUUID(),
      paymentId: this.makeid(16),
      paymentToken: this.makeid(32),
      subtotal,
      shipping,
      tax,
      total: subtotal + effectiveTax + effectiveShipping,
    };

    await this.checkoutRepository.set(customerId, serialize(checkout));

    return checkout;
  }

  async submit(customerId: string): Promise<CheckoutSubmitted> {
    const checkout = await this.get(customerId);

    if (!checkout) {
      throw new NotFoundException('Checkout not found');
    }

    // Checked before any money moves, because orders cannot be saved without them
    if (!checkout.shippingAddress?.email || !checkout.items?.length) {
      throw new BadRequestException(
        'Items and a shipping address with email are needed',
      );
    }

    // A repeated submit reuses the key, so it pays once and orders once
    const key = checkout.idempotencyKey;
    await this.walletService?.charge(customerId, checkout.total, key);

    let order: ExistingOrder;
    try {
      order = await this.ordersService.create(checkout);
    } catch (error) {
      // Give the money back only if orders clearly said no. After a timeout the
      // order may exist, and submitting again finishes the same purchase.
      if (this.walletService && error instanceof RefusedException) {
        await this.walletService.refund(customerId, key);
        this.logger.warn('order refused, payment refunded');
      }
      throw error;
    }

    await this.checkoutRepository.remove(customerId);

    return Promise.resolve({
      orderId: order.id,
      email: checkout.shippingAddress.email,
      items: checkout.items,
      subtotal: checkout.subtotal,
      shipping: checkout.shipping,
      tax: checkout.tax,
      total: checkout.total,
    });
  }

  /** Prices from the catalog. Empty if no catalog is configured. */
  private async realPrices(
    request: CheckoutRequest,
  ): Promise<Map<string, number>> {
    const prices = new Map<string, number>();
    if (this.priceService) {
      const ids = [...new Set(request.items.map((item) => item.id))];
      await Promise.all(
        ids.map(async (id) =>
          prices.set(id, await this.priceService.price(id)),
        ),
      );
    }
    return prices;
  }

  private makeid(length) {
    let result = '';
    const characters =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const charactersLength = characters.length;
    for (let i = 0; i < length; i++) {
      result += characters.charAt(Math.floor(Math.random() * charactersLength));
    }
    return result;
  }
}
