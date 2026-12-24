import { FeatureFlags } from '../common/FeatureFlags';
import { RefusedException } from '../common/ResilientClient';
import { PriceService } from './catalog/PriceService';
import { CheckoutService } from './checkout.service';
import { CheckoutRequest } from './models/CheckoutRequest';
import { InMemoryCheckoutRepository } from './repositories';
import { MockShippingService } from './shipping';
import { WalletService } from './wallet/WalletService';

describe('CheckoutService', () => {
  const orders = { create: jest.fn() };
  const wallet = { charge: jest.fn(), refund: jest.fn() };
  const prices = { price: jest.fn() };
  const flags = { isOn: jest.fn() };
  let service: CheckoutService;

  beforeEach(() => {
    jest.resetAllMocks();
    prices.price.mockResolvedValue(100);
    orders.create.mockResolvedValue({ id: 'order-1' });
    service = new CheckoutService(
      new InMemoryCheckoutRepository(),
      orders,
      new MockShippingService(''),
      wallet as unknown as WalletService,
      prices as unknown as PriceService,
      flags as unknown as FeatureFlags,
    );
  });

  const prepare = (email = 'alice@example.com') =>
    service.update('alice', {
      items: [{ id: 'p1', name: 'Watch', quantity: 2, price: 1 }],
      shippingAddress: { email },
      deliveryOptionToken: 'priority-mail',
    } as CheckoutRequest);

  it('uses the price from the catalog, not from the request', async () => {
    const checkout = await prepare();
    expect(checkout.subtotal).toBe(200);
    expect(checkout.items[0].price).toBe(100);
  });

  it('makes shipping free when the feature is on', async () => {
    const { total } = await prepare();
    flags.isOn.mockResolvedValue(true);
    expect((await prepare()).total).toBe(total - 10);
  });

  it('charges the total before it creates the order', async () => {
    const { total, idempotencyKey } = await prepare();
    expect((await service.submit('alice')).orderId).toBe('order-1');
    expect(wallet.charge).toHaveBeenCalledWith('alice', total, idempotencyKey);
    expect(wallet.refund).not.toHaveBeenCalled();
  });

  it('creates no order when the payment fails', async () => {
    await prepare();
    wallet.charge.mockRejectedValue(new Error('no money'));
    await expect(service.submit('alice')).rejects.toThrow('no money');
    expect(orders.create).not.toHaveBeenCalled();
  });

  it('refunds when orders refuses', async () => {
    const { idempotencyKey } = await prepare();
    orders.create.mockRejectedValue(new RefusedException('orders', 400));
    await expect(service.submit('alice')).rejects.toThrow(RefusedException);
    expect(wallet.refund).toHaveBeenCalledWith('alice', idempotencyKey);
  });

  it('keeps the payment and key when the result is unknown', async () => {
    await prepare();
    orders.create.mockRejectedValueOnce(new Error('timeout'));
    await expect(service.submit('alice')).rejects.toThrow('timeout');
    await service.submit('alice');
    expect(wallet.refund).not.toHaveBeenCalled();
    const [first, second] = wallet.charge.mock.calls;
    expect(second).toEqual(first);
  });

  it('takes no money without an email address', async () => {
    await prepare(null);
    await expect(service.submit('alice')).rejects.toMatchObject({
      status: 400,
    });
    expect(wallet.charge).not.toHaveBeenCalled();
  });
});
