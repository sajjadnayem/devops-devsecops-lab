import { ConsoleLogger, LogLevel } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

const storage = new AsyncLocalStorage<string>();

/** The ID of the request being handled, or undefined outside a request. */
export const requestId = () => storage.getStore();

/** Headers to add to every call to another service. */
export const requestIdHeader = (): Record<string, string> => {
  const id = requestId();
  return id ? { 'X-Request-ID': id } : {};
};

/** Takes the ID from the caller, or creates one, and sends it back. */
export function requestIdMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  const given = request.get('x-request-id') ?? '';
  // Anything unusual is replaced, so nobody can forge log lines
  const id = /^[A-Za-z0-9-]{8,64}$/.test(given) ? given : randomUUID();
  response.setHeader('X-Request-ID', id);
  storage.run(id, next);
}

/** One JSON object per line, with the request ID. */
export class JsonLogger extends ConsoleLogger {
  constructor() {
    super({ json: true, colors: false });
  }

  protected getJsonLogObject(
    message: unknown,
    options: {
      context: string;
      logLevel: LogLevel;
      writeStreamType?: 'stdout' | 'stderr';
      errorStack?: unknown;
    },
  ) {
    return {
      ...super.getJsonLogObject(message, options),
      service: 'checkout',
      requestId: requestId(),
    };
  }
}
