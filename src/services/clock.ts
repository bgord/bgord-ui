export class Clock {
  static now(): number {
    // eslint-disable-next-line no-restricted-globals
    return Date.now();
  }

  static iso(timestamp: number): string {
    // eslint-disable-next-line no-restricted-globals
    return new Date(timestamp).toISOString();
  }
}
