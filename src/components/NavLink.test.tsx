import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { NavLink } from "./NavLink";

describe("NavLink", () => {
  it("applies className when not active", () => {
    const { getByRole } = render(
      <MemoryRouter initialEntries={["/other"]}>
        <NavLink to="/somewhere" className="base" activeClassName="is-active">
          link
        </NavLink>
      </MemoryRouter>,
    );
    const link = getByRole("link");
    expect(link.className).toContain("base");
    expect(link.className).not.toContain("is-active");
  });

  it("applies activeClassName when route matches", () => {
    const { getByRole } = render(
      <MemoryRouter initialEntries={["/match"]}>
        <Routes>
          <Route
            path="/match"
            element={
              <NavLink to="/match" className="base" activeClassName="is-active">
                link
              </NavLink>
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(getByRole("link").className).toContain("is-active");
  });

  it("forwards refs", () => {
    let captured: HTMLAnchorElement | null = null;
    render(
      <MemoryRouter>
        <NavLink ref={(n) => (captured = n)} to="/x">
          x
        </NavLink>
      </MemoryRouter>,
    );
    expect(captured).not.toBeNull();
  });
});
