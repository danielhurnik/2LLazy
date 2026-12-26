import { describe, expect, it } from "vitest";
import { readableSalary } from "@/lib/text";

const withPlainSpaces = (text: string) => text.replace(/\u00a0/g, " ");

describe("readableSalary", () => {
  it("groups thousands and joins a range with an en dash", () => {
    expect(readableSalary("99173 - 126721 CZK / měsíc (b2b)")).toBe("99\u00a0173–126\u00a0721 CZK / měsíc (b2b)");
  });

  it("groups amounts of a million and more", () => {
    expect(withPlainSpaces(readableSalary("1200000 CZK / rok"))).toBe("1 200 000 CZK / rok");
  });

  it.each(["od 130 200 Kč", "až 130 000 Kč / měsíc", "250 Kč / hod", "Dohodou"])("leaves %s as the board wrote it", (salary) => {
    expect(readableSalary(salary)).toBe(salary);
  });
});
