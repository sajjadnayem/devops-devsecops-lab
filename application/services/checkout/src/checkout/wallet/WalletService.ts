import { ConflictException, HttpException } from '@nestjs/common';
import {
  CallSettings,
  RefusedException,
  ResilientClient,
} from '../../common/ResilientClient';

/** Takes payment from a customer's wallet, and gives it back. */
export class WalletService {
  private readonly client: ResilientClient;

  constructor(
    private readonly endpoint: string,
    private readonly serviceKey: string,
    settings: CallSettings,
  ) {
    this.client = new ResilientClient('wallet', settings);
  }

  async charge(customerId: string, amount: number, key: string): Promise<void> {
    try {
      await this.post('/charges', { customer_id: customerId, amount }, key);
    } catch (error) {
      if (error instanceof RefusedException && error.statusCode === 402) {
        throw new HttpException('Not enough money in the wallet.', 402);
      }
      if (error instanceof RefusedException && error.statusCode === 409) {
        throw new ConflictException(
          'This checkout was already refunded. Please start it again.',
        );
      }
      throw error;
    }
  }

  async refund(customerId: string, key: string): Promise<void> {
    await this.post('/refunds', { customer_id: customerId }, key);
  }

  // Safe to repeat: the wallet acts once for each key
  private post(path: string, body: object, key: string): Promise<unknown> {
    const headers = {
      'Idempotency-Key': key,
      'X-Service-Key': this.serviceKey,
    };
    return this.client.call(
      () => this.client.json(this.endpoint + path, { headers, body }),
      true,
    );
  }
}
