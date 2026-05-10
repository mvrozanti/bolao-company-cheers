import "@testing-library/jest-dom";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

if (typeof window !== "undefined") {
  // @ts-expect-error - jsdom doesn't implement scrollTo
  window.scrollTo = window.scrollTo || (() => {});
  // @ts-expect-error - jsdom doesn't implement scrollIntoView
  Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || (() => {});
}

if (typeof globalThis.ResizeObserver === "undefined") {
  // @ts-expect-error - patching for tests
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

if (typeof globalThis.IntersectionObserver === "undefined") {
  // @ts-expect-error - patching for tests
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
}

// Canvas 2D context stub — jsdom returns null otherwise.
function makeFakeContext() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return new Proxy(
    {
      canvas: null,
      createLinearGradient: () => grad,
      createRadialGradient: () => grad,
      createPattern: () => grad,
      measureText: (text: string) => ({ width: (text?.length ?? 0) * 5 }),
      getImageData: () => ({ data: new Uint8ClampedArray(4) }),
      putImageData: noop,
      drawImage: noop,
      save: noop,
      restore: noop,
      translate: noop,
      rotate: noop,
      scale: noop,
      beginPath: noop,
      closePath: noop,
      moveTo: noop,
      lineTo: noop,
      arc: noop,
      ellipse: noop,
      quadraticCurveTo: noop,
      bezierCurveTo: noop,
      rect: noop,
      stroke: noop,
      fill: noop,
      clip: noop,
      fillText: noop,
      strokeText: noop,
      fillRect: noop,
      strokeRect: noop,
      clearRect: noop,
      setLineDash: noop,
    },
    {
      get(target: any, prop) {
        if (prop in target) return target[prop];
        return undefined;
      },
      set(target: any, prop, val) {
        target[prop] = val;
        return true;
      },
    },
  );
}

// @ts-expect-error - patching for tests
HTMLCanvasElement.prototype.getContext = function () {
  return makeFakeContext();
};
// @ts-expect-error - patching for tests
HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) {
  cb(new Blob([new Uint8Array([0])], { type: "image/png" }));
};
// @ts-expect-error - patching for tests
HTMLCanvasElement.prototype.toDataURL = function () {
  return "data:image/png;base64,AAAA";
};

// Image: make .src setter immediately fire onload (and any registered listener)
// with synthetic dimensions. Radix Avatar uses addEventListener.
// @ts-expect-error - replacing global Image
globalThis.Image = class {
  onload: (() => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  width = 100;
  height = 100;
  crossOrigin: string | null = null;
  private listeners: Record<string, Array<(e: unknown) => void>> = {};
  addEventListener(type: string, cb: (e: unknown) => void) {
    (this.listeners[type] ||= []).push(cb);
  }
  removeEventListener(type: string, cb: (e: unknown) => void) {
    this.listeners[type] = (this.listeners[type] || []).filter((l) => l !== cb);
  }
  set src(_v: string) {
    queueMicrotask(() => {
      this.onload?.();
      (this.listeners["load"] || []).forEach((cb) => cb({}));
    });
  }
};

// URL.createObjectURL / revokeObjectURL stubs
if (typeof URL.createObjectURL === "undefined") {
  // @ts-expect-error - patching for tests
  URL.createObjectURL = () => "blob:mock";
  // @ts-expect-error - patching for tests
  URL.revokeObjectURL = () => {};
}
