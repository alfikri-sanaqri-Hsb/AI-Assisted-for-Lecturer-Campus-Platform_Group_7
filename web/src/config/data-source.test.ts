import { describe, expect, it } from "vitest";
import { parseApiDomains, selectContractReviewedDomains } from "./data-source";

describe("parseApiDomains", () => {
  it("undefined: himpunan kosong", () => {
    expect(parseApiDomains(undefined).size).toBe(0);
  });

  it("string kosong, spasi, atau hanya koma: himpunan kosong", () => {
    expect(parseApiDomains("").size).toBe(0);
    expect(parseApiDomains("  ").size).toBe(0);
    expect(parseApiDomains(" , ,").size).toBe(0);
  });

  it("memisah koma, mengabaikan spasi dan huruf besar/kecil", () => {
    expect([...parseApiDomains(" AUTH, students ")].sort()).toEqual(["auth", "students"]);
  });

  it("nama tidak dikenal dibuang", () => {
    expect([...parseApiDomains("auth,foo,bar")]).toEqual(["auth"]);
  });

  it("duplikat digabung", () => {
    expect([...parseApiDomains("auth,auth,AUTH")]).toEqual(["auth"]);
  });

  it("hanya memilih domain yang kontraknya ditinjau", () => {
    const all = "auth,students,mentors,materials,questions,tryouts,schedules,settings,audit";
    expect([...selectContractReviewedDomains(all)].sort()).toEqual([
      "audit",
      "auth",
      "materials",
      "mentors",
      "questions",
      "schedules",
      "settings",
      "students",
      "tryouts",
    ]);
  });
  it("mengenali kesembilan domain", () => {
    const all = "auth,students,mentors,materials,questions,tryouts,schedules,settings,audit";
    expect(parseApiDomains(all).size).toBe(9);
  });
});
