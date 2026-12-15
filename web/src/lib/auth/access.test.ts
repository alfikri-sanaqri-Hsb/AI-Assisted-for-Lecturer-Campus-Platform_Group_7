import { describe, expect, it } from "vitest";
import { decideAccess } from "./access";

describe("decideAccess", () => {
  it("tanpa sesi: ke /login", () => {
    expect(decideAccess(null, "admin")).toEqual({ action: "redirect", to: "/login" });
  });

  it("admin di area admin: boleh", () => {
    expect(decideAccess({ role: "admin" }, "admin")).toEqual({ action: "allow" });
  });

  it("mentor di area mentor: boleh", () => {
    expect(decideAccess({ role: "mentor" }, "mentor")).toEqual({ action: "allow" });
  });

  it("mentor di area admin: ke dashboard mentor", () => {
    expect(decideAccess({ role: "mentor" }, "admin")).toEqual({
      action: "redirect",
      to: "/mentor/dashboard",
    });
  });

  it("admin di area mentor: ke dashboard admin", () => {
    expect(decideAccess({ role: "admin" }, "mentor")).toEqual({
      action: "redirect",
      to: "/admin/dashboard",
    });
  });
});
