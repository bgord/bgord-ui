import type { UseFileConfigType } from "../hooks/use-file";
import { CalendarDay } from "./calendar-day";

type PatternTextConfigType = {
  min?: number;
  max?: number;
  required?: React.JSX.IntrinsicElements["input"]["required"];
};

type PatternExactConfigType = {
  text: string;
  required?: React.JSX.IntrinsicElements["input"]["required"];
};

type FileConfigType = {
  maxSize: { toBytes(): number };
  MimeRegistry: { entries: ReadonlyArray<{ mime: { toString(): string } }> };
};

const dates = {
  today: (timeZone?: string): string => CalendarDay.today(timeZone).toString(),
  tomorrow: (timeZone?: string): string => CalendarDay.today(timeZone).add(1).toString(),
  yesterday: (timeZone?: string): string => CalendarDay.today(timeZone).add(-1).toString(),
};

export class Form {
  static input(config: PatternTextConfigType): React.ComponentPropsWithoutRef<"input"> {
    const required = config.required ?? true;

    if (!config.min && !config.max) return { pattern: undefined, required };
    return { pattern: `.{${config.min ?? 0},${config.max ?? ""}}`, required };
  }

  static textarea(config: PatternTextConfigType): React.ComponentPropsWithoutRef<"textarea"> {
    return { minLength: config.min, maxLength: config.max, required: config.required ?? true };
  }

  static exact(config: PatternExactConfigType): React.ComponentPropsWithoutRef<"input"> {
    const required = config.required ?? true;

    return { pattern: config.text.replaceAll(/[\\^$.*+?()[\]{}|]/g, "\\$&"), required };
  }

  /** Call it from a Bun macro, otherwise server value objects end up in the web bundle. */
  static file(config: FileConfigType): UseFileConfigType {
    const constraints: Pick<UseFileConfigType, "maxSizeBytes" | "mimeTypes"> = {
      maxSizeBytes: config.maxSize.toBytes(),
      mimeTypes: config.MimeRegistry.entries.map((entry) => entry.mime.toString()),
    };

    return constraints as UseFileConfigType;
  }

  static date = { ...dates, min: dates, max: dates };
}
