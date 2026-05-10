import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useIsMobile } from "./use-mobile";

function setViewport(width: number) {
  Object.defineProperty(window, "innerWidth", {
    writable: true,
    configurable: true,
    value: width,
  });
}

describe("useIsMobile", () => {
  let listeners: Array<(e: unknown) => void> = [];

  beforeEach(() => {
    listeners = [];
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: (_: string, cb: (e: unknown) => void) => {
        listeners.push(cb);
      },
      removeEventListener: (_: string, cb: (e: unknown) => void) => {
        listeners = listeners.filter((l) => l !== cb);
      },
      dispatchEvent: () => true,
    })) as unknown as typeof window.matchMedia;
  });

  it("returns true when viewport is below the breakpoint", () => {
    setViewport(500);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);
  });

  it("returns false when viewport is at or above the breakpoint", () => {
    setViewport(1024);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);
  });

  it("updates when the matchMedia listener fires", () => {
    setViewport(1024);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);
    act(() => {
      setViewport(400);
      listeners.forEach((cb) => cb({}));
    });
    expect(result.current).toBe(true);
  });

  it("removes its listener on unmount", () => {
    setViewport(1024);
    const { unmount } = renderHook(() => useIsMobile());
    expect(listeners.length).toBe(1);
    unmount();
    expect(listeners.length).toBe(0);
  });
});
