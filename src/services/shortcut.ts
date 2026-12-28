const MODIFIERS = ["Shift", "Control", "Alt", "Meta"];

const SEQUENCE_TIMEOUT_MS = 1000;

// Examples: `j`, `Shift+a`, `[Shift]+?` (optional modifier), `g i` (sequence), `$mod+KeyN` (Meta on Apple, Control elsewhere)
export class Shortcut {
  private readonly presses: ReadonlyArray<ReadonlyArray<string>>;
  private matched = 0;
  private lastPressAt = 0;

  constructor(definition: string) {
    const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? "Meta" : "Control";

    this.presses = definition
      .replace("$mod", mod)
      .split(" ")
      .map((press) => press.split("+"));
  }

  // Returns true when the event completes the shortcut
  advance(event: KeyboardEvent): boolean {
    if (MODIFIERS.includes(event.key)) return false;
    if (event.timeStamp - this.lastPressAt > SEQUENCE_TIMEOUT_MS) this.matched = 0;

    const press = this.presses[this.matched] as ReadonlyArray<string>;

    this.matched = Shortcut.matches(press, event) ? this.matched + 1 : 0;
    this.lastPressAt = event.timeStamp;

    if (this.matched !== this.presses.length) return false;

    this.matched = 0;
    return true;
  }

  private static matches(press: ReadonlyArray<string>, event: KeyboardEvent): boolean {
    const key = press.at(-1)?.toLowerCase();

    if (key !== event.key.toLowerCase() && key !== event.code.toLowerCase()) return false;

    return MODIFIERS.every(
      (modifier) =>
        press.includes(`[${modifier}]`) || press.includes(modifier) === event.getModifierState(modifier),
    );
  }
}
