import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { reducer, toast, useToast } from "./use-toast";

describe("toast reducer", () => {
  it("ADD_TOAST appends and respects the limit of 1", () => {
    const s1 = reducer({ toasts: [] }, { type: "ADD_TOAST", toast: { id: "1", open: true } as any });
    expect(s1.toasts).toHaveLength(1);
    const s2 = reducer(s1, { type: "ADD_TOAST", toast: { id: "2", open: true } as any });
    expect(s2.toasts).toHaveLength(1);
    expect(s2.toasts[0].id).toBe("2");
  });

  it("UPDATE_TOAST merges fields onto the matching toast", () => {
    const s1 = reducer(
      { toasts: [{ id: "1", title: "hi", open: true } as any] },
      { type: "UPDATE_TOAST", toast: { id: "1", title: "bye" } as any },
    );
    expect((s1.toasts[0] as any).title).toBe("bye");
  });

  it("DISMISS_TOAST closes a specific toast", () => {
    const s1 = reducer(
      { toasts: [{ id: "1", open: true } as any] },
      { type: "DISMISS_TOAST", toastId: "1" },
    );
    expect(s1.toasts[0].open).toBe(false);
  });

  it("DISMISS_TOAST without id closes all", () => {
    const s1 = reducer(
      { toasts: [{ id: "1", open: true } as any, { id: "2", open: true } as any] },
      { type: "DISMISS_TOAST" },
    );
    expect(s1.toasts.every((t) => t.open === false)).toBe(true);
  });

  it("REMOVE_TOAST without id clears all", () => {
    const s = reducer({ toasts: [{ id: "1" } as any] }, { type: "REMOVE_TOAST" });
    expect(s.toasts).toEqual([]);
  });

  it("REMOVE_TOAST with id removes only that toast", () => {
    const s = reducer(
      { toasts: [{ id: "1" } as any, { id: "2" } as any] },
      { type: "REMOVE_TOAST", toastId: "1" },
    );
    expect(s.toasts.map((t) => t.id)).toEqual(["2"]);
  });
});

describe("useToast / toast()", () => {
  it("toast() returns id, dismiss, update and pushes into state", () => {
    const { result } = renderHook(() => useToast());
    let handle: ReturnType<typeof toast>;
    act(() => {
      handle = toast({ title: "Hello" });
    });
    expect(handle!.id).toBeDefined();
    expect(typeof handle!.dismiss).toBe("function");
    expect(typeof handle!.update).toBe("function");
    expect(result.current.toasts.length).toBe(1);
    expect((result.current.toasts[0] as any).title).toBe("Hello");
  });

  it("dismiss() marks the toast as not open", () => {
    const { result } = renderHook(() => useToast());
    let handle: ReturnType<typeof toast>;
    act(() => {
      handle = toast({ title: "Bye" });
    });
    act(() => handle!.dismiss());
    expect(result.current.toasts[0].open).toBe(false);
  });

  it("update() changes title in place", () => {
    const { result } = renderHook(() => useToast());
    let handle: ReturnType<typeof toast>;
    act(() => {
      handle = toast({ title: "Old" });
    });
    act(() => handle!.update({ id: handle!.id, title: "New" } as any));
    expect((result.current.toasts[0] as any).title).toBe("New");
  });

  it("hook-level dismiss(id) closes the matching toast", () => {
    const { result } = renderHook(() => useToast());
    let handle: ReturnType<typeof toast>;
    act(() => {
      handle = toast({ title: "X" });
    });
    act(() => result.current.dismiss(handle!.id));
    expect(result.current.toasts[0].open).toBe(false);
  });

  it("toast onOpenChange(false) triggers dismiss", () => {
    const { result } = renderHook(() => useToast());
    act(() => {
      toast({ title: "AutoClose" });
    });
    const t = result.current.toasts[0] as any;
    act(() => t.onOpenChange(false));
    expect(result.current.toasts[0].open).toBe(false);
  });
});
