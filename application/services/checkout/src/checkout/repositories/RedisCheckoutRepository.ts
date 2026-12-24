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
  Injectable,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ICheckoutRepository } from './ICheckoutRepository';
import { Redis } from 'ioredis';
import { createRedis } from '../../common/redis';

@Injectable()
export class RedisCheckoutRepository
  implements ICheckoutRepository, OnModuleDestroy
{
  private _client: Redis;
  private _readClient: Redis;

  constructor(
    private url: string,
    private readerUrl: string,
    private ttlSeconds: number,
  ) {}

  private async buildClient(url: string) {
    return createRedis(url);
  }

  async client() {
    if (!this._client) {
      this._client = await this.buildClient(this.url);
    }
    return this._client;
  }

  async readClient() {
    if (!this._readClient) {
      this._readClient = await this.buildClient(this.readerUrl);
    }
    return this._readClient;
  }

  // Implement onModuleDestroy to clean up Redis connections
  async onModuleDestroy() {
    try {
      if (this._client) {
        await this._client.quit();
        this._client = null;
      }

      if (this._readClient) {
        await this._readClient.quit();
        this._readClient = null;
      }
    } catch (error) {
      console.error('Error closing Redis connections:', error);
      throw error;
    }
  }

  async get(key: string): Promise<string> {
    const client = await this.readClient();

    return this.run(client.get(this.key(key)));
  }

  async set(key: string, value: string): Promise<string> {
    const client = await this.client();

    // Redis deletes an abandoned checkout by itself
    return this.run(client.set(this.key(key), value, 'EX', this.ttlSeconds));
  }

  async remove(key: string): Promise<void> {
    const client = await this.client();
    await this.run(client.del(this.key(key)));
    return Promise.resolve(null);
  }

  private key(customerId: string): string {
    return `checkout:${customerId}`;
  }

  private async run<T>(command: Promise<T>): Promise<T> {
    try {
      return await command;
    } catch {
      throw new ServiceUnavailableException(
        'Checkout is unavailable. Please try again shortly.',
      );
    }
  }

  async health() {
    try {
      const client = await this.client();
      await client.ping();
      return true;
    } catch (error) {
      console.error('Redis health check failed:', error);
      return false;
    }
  }
}
