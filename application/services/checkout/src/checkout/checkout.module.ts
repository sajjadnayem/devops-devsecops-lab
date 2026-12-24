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

import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { MockOrdersService, HttpOrdersService } from './orders';
import {
  InMemoryCheckoutRepository,
  ICheckoutRepository,
  RedisCheckoutRepository,
} from './repositories';
import { MockShippingService } from './shipping';
import { FeatureFlags } from '../common/FeatureFlags';
import { createRedis } from '../common/redis';
import { PriceService } from './catalog/PriceService';
import { WalletService } from './wallet/WalletService';

const orderServiceProvider = {
  provide: 'OrdersService',
  useFactory: (configService: ConfigService) => {
    const ordersEndpoint = configService.get('endpoints.orders');
    if (ordersEndpoint) {
      return new HttpOrdersService(
        ordersEndpoint,
        configService.get('orders'),
      );
    }
    return new MockOrdersService();
  },
  inject: [ConfigService],
};

const walletServiceProvider = {
  provide: 'WalletService',
  useFactory: (configService: ConfigService) => {
    const endpoint = configService.get('endpoints.wallet');
    if (!endpoint) {
      new Logger('CheckoutModule').warn('No wallet: orders are not charged');
      return null;
    }
    const settings = configService.get('wallet');
    if (!settings.serviceKey) {
      throw new Error('RETAIL_CHECKOUT_WALLET_SERVICE_KEY is required');
    }
    return new WalletService(endpoint, settings.serviceKey, settings);
  },
  inject: [ConfigService],
};

const priceServiceProvider = {
  provide: 'PriceService',
  useFactory: (configService: ConfigService) => {
    const endpoint = configService.get('endpoints.catalog');
    if (!endpoint) {
      new Logger('CheckoutModule').warn('No catalog: prices are not checked');
      return null;
    }
    const usesRedis = configService.get('persistence.provider') === 'redis';
    const settings = configService.get('catalog');
    return new PriceService(
      endpoint,
      settings,
      settings.cacheSeconds,
      usesRedis
        ? createRedis(configService.get('persistence.redis.url'))
        : undefined,
    );
  },
  inject: [ConfigService],
};

const featureFlagsProvider = {
  provide: FeatureFlags,
  useFactory: (configService: ConfigService) =>
    new FeatureFlags(
      configService.get('features'),
      configService.get('persistence.provider') === 'redis'
        ? createRedis(configService.get('persistence.redis.url'))
        : undefined,
    ),
  inject: [ConfigService],
};

const shippingServiceProvider = {
  provide: 'ShippingService',
  useFactory: (configService: ConfigService) => {
    return new MockShippingService(configService.get('shipping.prefix'));
  },
  inject: [ConfigService],
};

const repositoryProvider = {
  provide: 'CheckoutRepository',
  useFactory: (configService: ConfigService) => {
    const persistenceProvider = configService.get('persistence.provider');
    const redisUrl = configService.get('persistence.redis.url');
    let redisReaderUrl = configService.get('persistence.redis.reader.url');

    if (!redisReaderUrl) {
      redisReaderUrl = redisUrl;
    }

    let repository: ICheckoutRepository;
    const logger = new Logger();

    if (persistenceProvider === 'redis') {
      let tls = '';
      if (redisReaderUrl.startsWith('rediss://')) {
        tls = ' with TLS';
      }
      logger.log('Using redis persistence' + tls);
      repository = new RedisCheckoutRepository(
        redisUrl,
        redisReaderUrl,
        configService.get('persistence.redis.ttlSeconds'),
      );
    } else {
      logger.log('Using in-memory persistence');
      repository = new InMemoryCheckoutRepository();
    }

    return repository;
  },
  inject: [ConfigService],
};

@Module({
  imports: [ConfigModule],
  controllers: [CheckoutController],
  providers: [
    orderServiceProvider,
    shippingServiceProvider,
    walletServiceProvider,
    priceServiceProvider,
    featureFlagsProvider,
    repositoryProvider,
    CheckoutService,
  ],
})
export class CheckoutModule {}
