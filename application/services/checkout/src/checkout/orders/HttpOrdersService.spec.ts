import { createServer, IncomingMessage, Server, ServerResponse } from 'http';
import { AddressInfo } from 'net';
import { Checkout } from '../models/Checkout';
import { CallSettings } from '../../common/ResilientClient';
import { HttpOrdersService } from './HttpOrdersService';

type Handler = (req: IncomingMessage, res: ServerResponse) => void;

const ok: Handler = (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.end('{"id":"order-1","items":[]}');
};
const status =
  (code: number): Handler =>
  (_req, res) => {
    res.statusCode = code;
    res.end();
  };
const silent: Handler = () => {};

describe('HttpOrdersService', () => {
  let server: Server;
  let handlers: Handler[];
  let keys: string[];

  beforeEach(async () => {
    keys = [];
    server = createServer((req, res) => {
      keys.push(req.headers['idempotency-key'] as string);
      // The last handler answers every later request too
      (handlers.length > 1 ? handlers.shift() : handlers[0])(req, res);
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  });

  afterEach(async () => {
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  });

  const service = (settings: Partial<CallSettings> = {}) =>
    new HttpOrdersService(
      `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      {
        timeoutMs: 100,
        maxAttempts: 3,
        breakerFailures: 5,
        breakerOpenMs: 300,
        ...settings,
      },
    );
  const checkout = (idempotencyKey?: string) =>
    ({ idempotencyKey, shippingAddress: {}, items: [] }) as Checkout;

  it('retries a temporary failure with the same key', async () => {
    handlers = [status(503), silent, ok];
    const order = await service().create(checkout('key-1'));
    expect(order.id).toBe('order-1');
    expect(keys).toEqual(['key-1', 'key-1', 'key-1']);
  });

  it('answers 504 when every attempt times out', async () => {
    handlers = [silent];
    await expect(service().create(checkout('key-1'))).rejects.toMatchObject({
      status: 504,
    });
    expect(keys).toHaveLength(3);
  });

  it('does not retry a refused request', async () => {
    handlers = [status(400)];
    await expect(service().create(checkout('key-1'))).rejects.toMatchObject({
      status: 502,
    });
    expect(keys).toHaveLength(1);
  });

  it('does not retry without a key', async () => {
    handlers = [status(503)];
    await expect(service().create(checkout())).rejects.toMatchObject({
      status: 502,
    });
    expect(keys).toHaveLength(1);
  });

  it('does not blame orders for a checkout without an address', async () => {
    handlers = [ok];
    const orders = service({ breakerFailures: 1 });
    await expect(
      orders.create({ idempotencyKey: 'key-1', items: [] } as Checkout),
    ).rejects.toThrow(TypeError);
    expect((await orders.create(checkout('key-2'))).id).toBe('order-1');
  });

  it('stops calling after repeated failures, then recovers', async () => {
    handlers = [status(503), status(503), ok];
    const orders = service({ maxAttempts: 1, breakerFailures: 2 });
    for (const expected of [502, 502, 503]) {
      await expect(orders.create(checkout('key-1'))).rejects.toMatchObject({
        status: expected,
      });
    }
    expect(keys).toHaveLength(2);

    await new Promise((done) => setTimeout(done, 350));
    expect((await orders.create(checkout('key-1'))).id).toBe('order-1');
  });
});
