import { describe, expect, it } from "vitest";
import { sanitizeRedirectPath } from "./redirect";

describe("sanitizeRedirectPath", () => {
  it("allows safe internal relative paths with query strings", () => {
    expect(sanitizeRedirectPath("/profile")).toBe("/profile");
    expect(sanitizeRedirectPath("/dashboard?tab=phases")).toBe("/dashboard?tab=phases");
    expect(sanitizeRedirectPath("/step/s1")).toBe("/step/s1");
  });

  it("blocks external, protocol-relative, backslash, and control-char URLs", () => {
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/profile\r\nSet-Cookie: bad=1")).toBe("/dashboard");
  });

  it("prevents redirect loops back to auth routes", () => {
    expect(sanitizeRedirectPath("/login")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/signup?redirect=/profile")).toBe("/dashboard");
  });

  it("falls back when undefined or empty", () => {
    expect(sanitizeRedirectPath(undefined)).toBe("/dashboard");
    expect(sanitizeRedirectPath("   ", "/home")).toBe("/home");
  });
});
