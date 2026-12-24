import { BadRequestException, Logger } from '@nestjs/common';
import { Redis } from 'ioredis';
import {
  CallSettings,
  RefusedException,
  ResilientClient,
} from '../../common/ResilientClient';

/** Finds the real price of a product, so a customer cannot choose one. */
export class PriceService {
  private readonly logger = new Logger(PriceService.name);
  private readonly client: ResilientClient;

  constructor(
    private readonly endpoint: string,
    settings: CallSettings,
    private readonly cacheSeconds: number,
    private readonly cache?: Redis,
  ) {
    this.client = new ResilientClient('catalog', settings);
  }

  async price(productId: string): Promise<number> {
    const key = `price:${productId}`;
    const cached = await this.readCache(key);
    if (cached !== null) {
      return cached;
    }

    const price = await this.ask(productId);
    await this.writeCache(key, price);
    return price;
  }

  private async ask(productId: string): Promise<number> {
    const url = `${this.endpoint}/catalog/products/${encodeURIComponent(productId)}`;
    try {
      const product = await this.client.call(
        () => this.client.json<{ price: number }>(url),
        true,
      );
      return product.price;
    } catch (error) {
      if (error instanceof RefusedException && error.statusCode === 404) {
        throw new BadRequestException('Unknown product.');
      }
      throw error;
    }
  }

  // The cache only saves time. Without it, we ask catalog.
  private async readCache(key: string): Promise<number | null> {
    try {
      const value = await this.cache?.get(key);
      return value ? Number(value) : null;
    } catch (error) {
      this.logger.warn(`price cache not readable: ${error.message}`);
      return null;
    }
  }

  private async writeCache(key: string, price: number): Promise<void> {
    try {
      await this.cache?.set(key, price, 'EX', this.cacheSeconds);
    } catch (error) {
      this.logger.warn(`price cache not writable: ${error.message}`);
    }
  }

  async onModuleDestroy() {
    this.cache?.disconnect();
  }
}
