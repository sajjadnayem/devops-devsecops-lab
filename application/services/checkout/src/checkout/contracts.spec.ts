import { readFileSync } from 'fs';
import { createServer, IncomingHttpHeaders, Server } from 'http';
import { AddressInfo } from 'net';
import { join } from 'path';
import { Checkout } from './models/Checkout';
import { HttpOrdersService } from './orders';
import { WalletService } from './wallet/WalletService';

// The services on the other side test themselves against the same files
const contract = (name: string) =>
  JSON.parse(
    readFileSync(
      join(__dirname, '../../../../contracts', `${name}.json`),
      'utf8',
    ),
  );

describe('What checkout sends to other services', () => {
  const settings = {
    timeoutMs: 1000,
    maxAttempts: 1,
    breakerFailures: 5,
    breakerOpenMs: 1000,
  };
  let server: Server;
  let url: string;
  let status = 200;
  let received: { url: string; headers: IncomingHttpHeaders; body: any }; // eslint-disable-line @typescript-eslint/no-explicit-any

  beforeAll(async () => {
    server = createServer((req, res) => {
      let text = '';
      req.on('data', (part) => (text += part));
      req.on('end', () => {
        received = {
          url: req.url,
          headers: req.headers,
          body: JSON.parse(text),
        };
        res.statusCode = status;
        res.end('{"id":"order-1"}');
      });
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  });

  it('matches the contract with orders', async () => {
    const { request } = contract('checkout-orders');
    const { zipCode, ...address } = request.body.shippingAddress;
    const checkout = {
      idempotencyKey: request.headers['Idempotency-Key'],
      shippingAddress: { ...address, zip: zipCode },
      items: request.body.items.map((item) => ({
        id: item.productId,
        name: 'Watch',
        price: item.unitCost,
        quantity: item.quantity,
        totalCost: item.totalCost,
      })),
    } as Checkout;

    await new HttpOrdersService(url, settings).create(checkout);

    expect(received.url).toBe('/orders');
    expect(received.body).toEqual(request.body);
    expect(received.headers['idempotency-key']).toBe('contract-key-1');
  });

  it('matches the contract with the wallet', async () => {
    const { request, statusCodes } = contract('checkout-wallet');
    const { customer_id, amount } = request.body;
    const wallet = new WalletService(url, 'secret', settings);

    status = statusCodes.paid;
    await wallet.charge(customer_id, amount, 'contract-key-1');
    expect(received.url).toBe('/charges');
    expect(received.body).toEqual(request.body);
    expect(received.headers['idempotency-key']).toBe('contract-key-1');
    expect(received.headers[request.secretHeader.toLowerCase()]).toBe('secret');

    status = statusCodes.notEnoughMoney;
    await expect(
      wallet.charge(customer_id, amount, 'contract-key-1'),
    ).rejects.toMatchObject({ status: 402 });
  });
});
