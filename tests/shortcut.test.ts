import { describe, expect, spyOn, test } from "bun:test";
import { Shortcut } from "../src/services/shortcut";

function press(key: string, init: KeyboardEventInit = {}, timeStamp = 0) {
  const event = new KeyboardEvent("keydown", { key, ...init });
  Object.defineProperty(event, "timeStamp", { value: timeStamp });
  return event;
}

describe("Shortcut", () => {
  test("key", () => {
    expect(new Shortcut("j").advance(press("j"))).toEqual(true);
    expect(new Shortcut("j").advance(press("k"))).toEqual(false);
  });

  test("key - case-insensitive", () => {
    expect(new Shortcut("j").advance(press("J"))).toEqual(true);
    expect(new Shortcut("escape").advance(press("Escape"))).toEqual(true);
  });

  test("key - code", () => {
    expect(new Shortcut("KeyN").advance(press("ń", { code: "KeyN" }))).toEqual(true);
    expect(new Shortcut("KeyN").advance(press("n", { code: "KeyM" }))).toEqual(false);
  });

  test("modifier - required", () => {
    expect(new Shortcut("Shift+a").advance(press("A", { shiftKey: true }))).toEqual(true);
    expect(new Shortcut("Shift+a").advance(press("a"))).toEqual(false);
  });

  test("modifier - optional", () => {
    expect(new Shortcut("[Shift]+?").advance(press("?", { shiftKey: true }))).toEqual(true);
    expect(new Shortcut("[Shift]+?").advance(press("?"))).toEqual(true);
    expect(new Shortcut("[Shift]+?").advance(press("?", { metaKey: true }))).toEqual(false);
  });

  test.each(["shiftKey", "ctrlKey", "altKey", "metaKey"])("modifier - unexpected %s", (modifier) => {
    expect(new Shortcut("c").advance(press("c", { [modifier]: true }))).toEqual(false);
  });

  test("modifier - $mod on Apple devices", () => {
    using _ = spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    const shortcut = new Shortcut("$mod+Control+KeyN");

    expect(shortcut.advance(press("n", { code: "KeyN", metaKey: true, ctrlKey: true }))).toEqual(true);
    expect(shortcut.advance(press("n", { code: "KeyN", ctrlKey: true }))).toEqual(false);
  });

  test("modifier - $mod elsewhere", () => {
    using _ = spyOn(navigator, "platform", "get").mockReturnValue("Win32");

    expect(new Shortcut("$mod+k").advance(press("k", { ctrlKey: true }))).toEqual(true);
    expect(new Shortcut("$mod+k").advance(press("k", { metaKey: true }))).toEqual(false);
  });

  test("sequence", () => {
    const shortcut = new Shortcut("g i");

    expect(shortcut.advance(press("g"))).toEqual(false);
    expect(shortcut.advance(press("i"))).toEqual(true);
    expect(shortcut.advance(press("i"))).toEqual(false);
  });

  test("sequence - interrupted by another key", () => {
    const shortcut = new Shortcut("g i");

    shortcut.advance(press("g"));
    shortcut.advance(press("x"));

    expect(shortcut.advance(press("i"))).toEqual(false);
  });

  test("sequence - not interrupted by a modifier", () => {
    const shortcut = new Shortcut("g Shift+i");

    shortcut.advance(press("g"));

    expect(shortcut.advance(press("Shift", { shiftKey: true }))).toEqual(false);
    expect(shortcut.advance(press("I", { shiftKey: true }))).toEqual(true);
  });

  test("sequence - within the timeout", () => {
    const shortcut = new Shortcut("g i");

    shortcut.advance(press("g", {}, 5000));

    expect(shortcut.advance(press("i", {}, 6000))).toEqual(true);
  });

  test("sequence - after the timeout", () => {
    const shortcut = new Shortcut("g i");

    shortcut.advance(press("g", {}, 5000));

    expect(shortcut.advance(press("i", {}, 6001))).toEqual(false);
  });
});
