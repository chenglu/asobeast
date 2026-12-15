import { describe, expect, it } from "vitest";
import { WEB_CHINESE, LOCALE_HEADER } from "@asobeast/shared";
import { localeHeader } from "../lib/api/locale-header";
import { fieldOfAuthError } from "../components/auth/field-error";
import ui from "../../translations/zh-CN.json";

const args = (value: string) => (value.match(/\{\d+\}/g) ?? []).sort();
describe("Chinese copy", () => {
  it("preserves every interpolated value", () => {
    for (const catalog of [ui]) {
      for (const [source, target] of Object.entries(catalog)) {
        expect(args(target), source).toEqual(args(source));
        expect(target.trim().length).toBeGreaterThan(0);
      }
    }
  });
  it("does not translate bearer headers or commands", () => {
    for (const source of Object.keys(ui)) {
      expect(source).not.toMatch(
        /^(?:Bearer |Header\s+Authorization:|claude mcp |gemini mcp )/,
      );
    }
  });
  it("forwards the web edition without affecting tokens", () => {
    const saved = process.env.NEXT_PUBLIC_WEB_EDITION;
    try {
      process.env.NEXT_PUBLIC_WEB_EDITION = WEB_CHINESE;
      expect(localeHeader(null, null)).toEqual({
        [LOCALE_HEADER]: WEB_CHINESE,
      });
      expect(localeHeader(null, "Bearer example")).toEqual({});
    } finally {
      if (saved === undefined) delete process.env.NEXT_PUBLIC_WEB_EDITION;
      else process.env.NEXT_PUBLIC_WEB_EDITION = saved;
    }
  });
  it("uses the field provided by the API for translated validation errors", () => {
    expect(
      fieldOfAuthError({
        statusCode: 401,
        message: "当前密码不正确",
        authField: "current",
      }),
    ).toBe("current");
  });
});
