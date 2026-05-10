import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ErrorBoundary from "./ErrorBoundary";

const Boom = ({ msg = "kaboom" }: { msg?: string }) => {
  throw new Error(msg);
};

describe("ErrorBoundary", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("renders children when no error", () => {
    render(
      <ErrorBoundary>
        <div>safe</div>
      </ErrorBoundary>,
    );
    expect(screen.getByText("safe")).toBeInTheDocument();
  });

  it("renders fallback when one is provided", () => {
    render(
      <ErrorBoundary fallback={<div>custom fallback</div>}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByText("custom fallback")).toBeInTheDocument();
  });

  it("renders default error UI with the error message", () => {
    render(
      <ErrorBoundary>
        <Boom msg="hello world" />
      </ErrorBoundary>,
    );
    expect(screen.getByText("Ocorreu um erro inesperado")).toBeInTheDocument();
    expect(screen.getByText(/hello world/)).toBeInTheDocument();
  });

  it("Recarregar reloads the page", () => {
    const reload = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: { ...window.location, reload, href: "/" },
    });
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Recarregar/ }));
    expect(reload).toHaveBeenCalled();
  });

  it("Voltar ao início navigates home", () => {
    Object.defineProperty(window, "location", {
      writable: true,
      value: { ...window.location, href: "/start" },
    });
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Voltar ao início/ }));
    expect(window.location.href).toBe("/");
  });
});
