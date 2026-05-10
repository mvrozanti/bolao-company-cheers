import { describe, it, expect, vi } from "vitest";

vi.mock("./Landing", () => ({ default: () => <div>landing</div> }));

import Index from "./Index";

describe("Index", () => {
  it("re-exports Landing", () => {
    expect(Index).toBeDefined();
  });
});
