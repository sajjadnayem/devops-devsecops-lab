import { Logger } from '@nestjs/common';
import { Redis } from 'ioredis';

/**
 * Switches a feature on or off while the service runs.
 *
 * Redis decides first: SET feature:free-shipping on. Without a value there, or
 * without Redis, the list from the environment decides.
 */
export class FeatureFlags {
  private readonly logger = new Logger(FeatureFlags.name);

  constructor(
    private readonly onByDefault: string[],
    private readonly redis?: Redis,
  ) {}

  async isOn(name: string): Promise<boolean> {
    try {
      const value = await this.redis?.get(`feature:${name}`);
      if (value) {
        return value === 'on';
      }
    } catch (error) {
      this.logger.warn(`flags not readable: ${error.message}`);
    }
    return this.onByDefault.includes(name);
  }

  onModuleDestroy() {
    this.redis?.disconnect();
  }
}
