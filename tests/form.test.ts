import { describe, expect, setSystemTime, test } from "bun:test";
import { Form } from "../src/services/form";

const now = 1791412200000;
const timeZone = "Europe/Warsaw";

describe("Form", () => {
  test("input - default value", () => {
    expect(Form.input({})).toEqual({ pattern: undefined, required: true });
  });

  test("input - default value - non required", () => {
    expect(Form.input({ required: false })).toEqual({ pattern: undefined, required: false });
  });

  test("input - min", () => {
    expect(Form.input({ min: 1 })).toEqual({ pattern: ".{1,}", required: true });
  });

  test("input - max", () => {
    expect(Form.input({ max: 2 })).toEqual({ pattern: ".{0,2}", required: true });
  });

  test("input - min + max", () => {
    expect(Form.input({ min: 1, max: 2 })).toEqual({ pattern: ".{1,2}", required: true });
  });

  test("textarea - default value", () => {
    expect(Form.textarea({})).toEqual({ required: true });
  });

  test("textarea - default value - non required", () => {
    expect(Form.textarea({ required: false })).toEqual({ required: false });
  });

  test("textarea - min", () => {
    expect(Form.textarea({ min: 1 })).toEqual({ minLength: 1, required: true });
  });

  test("textarea - max", () => {
    expect(Form.textarea({ max: 2 })).toEqual({ maxLength: 2, required: true });
  });

  test("textarea - min + max", () => {
    expect(Form.textarea({ min: 1, max: 2 })).toEqual({
      minLength: 1,
      maxLength: 2,
      required: true,
    });
  });

  test("exact - required", () => {
    expect(Form.exact({ text: "delete" })).toEqual({ pattern: "delete", required: true });
  });

  test("exact - non required", () => {
    expect(Form.exact({ text: "delete", required: false })).toEqual({ pattern: "delete", required: false });
  });

  test("exact - special characters", () => {
    const { pattern } = Form.exact({ text: "a\\b (c)?" });

    expect(pattern).toEqual("a\\\\b \\(c\\)\\?");
    expect(new RegExp(`^(?:${pattern})$`, "v").test("a\\b (c)?")).toEqual(true);
  });

  test("file", () => {
    const maxSize = { toBytes: () => 1024 };
    const MimeRegistry = { entries: [{ mime: "image/png" }, { mime: "image/jpeg" }] };

    expect<object>(Form.file({ maxSize, MimeRegistry })).toEqual({
      maxSizeBytes: 1024,
      mimeTypes: ["image/png", "image/jpeg"],
    });
  });

  test("date - today", () => {
    setSystemTime(now);

    expect(Form.date.today()).toEqual("2026-10-07");
  });

  test("date - today - time zone", () => {
    setSystemTime(now);

    expect(Form.date.today(timeZone)).toEqual("2026-10-08");
  });

  test("date - tomorrow", () => {
    setSystemTime(now);

    expect(Form.date.tomorrow()).toEqual("2026-10-08");
  });

  test("date - tomorrow - time zone", () => {
    setSystemTime(now);

    expect(Form.date.tomorrow(timeZone)).toEqual("2026-10-09");
  });

  test("date - yesterday", () => {
    setSystemTime(now);

    expect(Form.date.yesterday()).toEqual("2026-10-06");
  });

  test("date - yesterday - time zone", () => {
    setSystemTime(now);

    expect(Form.date.yesterday(timeZone)).toEqual("2026-10-07");
  });

  test("date - min/max aliases", () => {
    setSystemTime(now);

    expect([Form.date.min.today(), Form.date.max.today()]).toEqual(["2026-10-07", "2026-10-07"]);
  });
});
