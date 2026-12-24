import {
  BadGatewayException,
  GatewayTimeoutException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { CircuitBreaker } from './CircuitBreaker';
import { requestIdHeader } from './request-context';

const FIRST_RETRY_WAIT_MS = 200;

export interface CallSettings {
  timeoutMs: number;
  maxAttempts: number;
  breakerFailures: number;
  breakerOpenMs: number;
}

interface CallError {
  name?: string;
  message?: string;
  statusCode?: number;
  cause?: { code?: string };
}

/** The other service answered, and said no (4xx). Trying again will not help. */
export class RefusedException extends BadGatewayException {
  constructor(
    service: string,
    public readonly statusCode: number,
  ) {
    super(`${service} refused the request.`);
  }
}

/** Calls one other service, with retries and a circuit breaker. */
export class ResilientClient {
  private readonly logger: Logger;
  private readonly breaker: CircuitBreaker;

  constructor(
    private readonly service: string,
    private readonly settings: CallSettings,
  ) {
    this.logger = new Logger(`${service}-client`);
    this.breaker = new CircuitBreaker(
      settings.breakerFailures,
      settings.breakerOpenMs,
    );
  }

  /** Only pass canRepeat = true if doing it twice is harmless. */
  async call<T>(send: () => Promise<T>, canRepeat: boolean): Promise<T> {
    const attempts = canRepeat ? this.settings.maxAttempts : 1;

    for (let attempt = 1; ; attempt++) {
      if (!this.breaker.allowsCall()) {
        this.logger.warn(`circuit open, ${this.service} not called`);
        throw new ServiceUnavailableException(
          `${this.service} is unavailable. Please try again shortly.`,
        );
      }

      try {
        const result = await send();
        this.breaker.succeeded();
        return result;
      } catch (error) {
        const temporary = this.isTemporary(error);
        if (temporary) {
          this.breaker.failed();
        } else {
          // It answered, so it is available. It refused this request.
          this.breaker.succeeded();
        }

        const failure = this.toHttpException(error, attempt);
        if (!temporary || attempt >= attempts) {
          throw failure;
        }
        await this.waitBeforeRetry(attempt);
      }
    }
  }

  /** Sends JSON and reads JSON, within the time limit. */
  async json<T>(
    url: string,
    options: { headers?: Record<string, string>; body?: object } = {},
  ): Promise<T> {
    const response = await fetch(url, {
      method: options.body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...requestIdHeader(),
        ...options.headers,
      },
      body: options.body && JSON.stringify(options.body),
      signal: AbortSignal.timeout(this.settings.timeoutMs),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw { statusCode: response.status };
    }
    return (await response.json()) as T;
  }

  // Timeouts and connection errors have no status code
  private isTemporary(error: CallError): boolean {
    return error?.statusCode === undefined || error.statusCode >= 500;
  }

  // Waits grow each time. The random part stops many callers retrying together.
  private waitBeforeRetry(attempt: number): Promise<void> {
    const longest = FIRST_RETRY_WAIT_MS * 2 ** (attempt - 1);
    const wait = longest / 2 + Math.random() * (longest / 2);
    return new Promise((resolve) => setTimeout(resolve, wait));
  }

  private toHttpException(error: CallError, attempt: number) {
    if (error?.name === 'TimeoutError') {
      this.logger.warn(
        `attempt ${attempt}: no answer within ${this.settings.timeoutMs}ms`,
      );
      // The work may still be done, so do not claim that it failed.
      return new GatewayTimeoutException(
        `${this.service} did not answer in time. The request may still be completed.`,
      );
    }

    const reason = error?.statusCode ?? error?.cause?.code ?? error?.message;
    this.logger.warn(`attempt ${attempt}: call failed: ${reason}`);
    if (!this.isTemporary(error)) {
      return new RefusedException(this.service, error.statusCode);
    }
    return new BadGatewayException(
      `${this.service} could not process the request.`,
    );
  }
}
