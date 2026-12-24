/**
 * Stops calls to a service that keeps failing.
 *
 * Closed: calls pass. Open: calls are refused until openMs has passed.
 * Then one trial call passes. Success closes the circuit, failure reopens it.
 */
export class CircuitBreaker {
  private failures = 0;
  private openUntil = 0;
  private trialRunning = false;

  constructor(
    private readonly maxFailures: number,
    private readonly openMs: number,
  ) {}

  allowsCall(): boolean {
    if (this.failures < this.maxFailures) {
      return true;
    }
    if (this.trialRunning || Date.now() < this.openUntil) {
      return false;
    }
    this.trialRunning = true;
    return true;
  }

  succeeded(): void {
    this.failures = 0;
    this.trialRunning = false;
  }

  failed(): void {
    this.failures++;
    this.trialRunning = false;
    if (this.failures >= this.maxFailures) {
      this.openUntil = Date.now() + this.openMs;
    }
  }
}
