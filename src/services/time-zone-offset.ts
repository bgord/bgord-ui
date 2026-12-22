export class TimeZoneOffset {
  static get() {
    // eslint-disable-next-line no-restricted-globals
    return { "time-zone-offset": new Date().getTimezoneOffset().toString() };
  }
}
