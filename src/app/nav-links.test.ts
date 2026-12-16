import { describe, expect, it } from "vitest";
import { isActive, navLinksFor } from "@/app/nav-links";

const MODULE_HREFS = ["/optimizer", "/compare", "/cpp", "/tracker", "/annual-fee"];

describe("isActive", () => {
  it("marks the dashboard active only on the root path", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/optimizer", "/")).toBe(false);
  });

  it("marks a module active on its own path and its sub-paths", () => {
    expect(isActive("/wallet", "/wallet")).toBe(true);
    expect(isActive("/wallet/edit", "/wallet")).toBe(true);
  });

  it("does not match a different path that shares a prefix", () => {
    expect(isActive("/walletx", "/wallet")).toBe(false);
    expect(isActive("/compare-old", "/compare")).toBe(false);
  });

  it("ignores a trailing slash", () => {
    expect(isActive("/cpp/", "/cpp")).toBe(true);
  });
});

describe("navLinksFor", () => {
  it("links the dashboard, all five modules and the wallet for a user", () => {
    const hrefs = navLinksFor(false).map((link) => link.href);
    expect(hrefs[0]).toBe("/");
    expect(hrefs).toEqual(expect.arrayContaining([...MODULE_HREFS, "/wallet"]));
    expect(hrefs).not.toContain("/admin");
  });

  it("adds the admin link only for admins", () => {
    expect(navLinksFor(true).map((link) => link.href)).toContain("/admin");
  });

  it("gives every link a non-empty label and a unique href", () => {
    const links = navLinksFor(true);
    expect(links.every((link) => link.label.trim().length > 0)).toBe(true);
    expect(new Set(links.map((link) => link.href)).size).toBe(links.length);
  });
});
