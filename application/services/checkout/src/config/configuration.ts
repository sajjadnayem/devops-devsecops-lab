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

function integerSetting(
  name: string,
  defaultValue: number,
  min: number,
  max: number,
): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') {
    return defaultValue;
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be a whole number from ${min} to ${max}`);
  }
  return value;
}

// Limits for calls to one other service
const callSettings = (service: string) => {
  const prefix = `RETAIL_CHECKOUT_${service}`;
  return {
    timeoutMs: integerSetting(`${prefix}_TIMEOUT_MS`, 2000, 100, 30000),
    maxAttempts: integerSetting(`${prefix}_MAX_ATTEMPTS`, 3, 1, 5),
    breakerFailures: integerSetting(`${prefix}_BREAKER_FAILURES`, 5, 1, 100),
    breakerOpenMs: integerSetting(
      `${prefix}_BREAKER_OPEN_MS`,
      10000,
      100,
      300000,
    ),
  };
};

export default () => ({
  persistence: {
    provider: process.env.RETAIL_CHECKOUT_PERSISTENCE_PROVIDER || 'in-memory',
    redis: {
      url: process.env.RETAIL_CHECKOUT_PERSISTENCE_REDIS_URL || '',
      reader: {
        url: process.env.RETAIL_CHECKOUT_PERSISTENCE_REDIS_READER_URL || '',
      },
      ttlSeconds: integerSetting(
        'RETAIL_CHECKOUT_PERSISTENCE_REDIS_TTL_SECONDS',
        3600,
        1,
        604800,
      ),
    },
  },
  // Features that are on unless Redis says otherwise
  features: (process.env.RETAIL_CHECKOUT_FEATURES || '')
    .split(',')
    .map((name) => name.trim()),
  endpoints: {
    orders: process.env.RETAIL_CHECKOUT_ENDPOINTS_ORDERS || '',
    wallet: process.env.RETAIL_CHECKOUT_ENDPOINTS_WALLET || '',
    catalog: process.env.RETAIL_CHECKOUT_ENDPOINTS_CATALOG || '',
  },
  orders: callSettings('ORDERS'),
  wallet: {
    ...callSettings('WALLET'),
    serviceKey: process.env.RETAIL_CHECKOUT_WALLET_SERVICE_KEY || '',
  },
  catalog: {
    ...callSettings('CATALOG'),
    cacheSeconds: integerSetting(
      'RETAIL_CHECKOUT_CATALOG_CACHE_SECONDS',
      60,
      1,
      86400,
    ),
  },
  shipping: {
    prefix: process.env.RETAIL_CHECKOUT_SHIPPING_NAME_PREFIX || '',
  },
});
