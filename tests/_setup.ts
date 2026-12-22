import { afterEach, jest, setSystemTime } from "bun:test";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
  setSystemTime();
  jest.useRealTimers();
});
