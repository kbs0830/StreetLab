import { describe, expect, it } from "vitest";
import { fitText } from "./fit-text";

// 每個字寬等於字級
const measure = (text: string, size: number) => [...text].length * size;

describe("fitText", () => {
  it("keeps the first size on one line when it fits", () => {
    expect(fitText("abc", 100, [30, 20], 2, measure)).toEqual({ size: 30, lines: ["abc"] });
  });

  it("shrinks and wraps a long name without dropping characters", () => {
    const name = "路".repeat(80);
    const fit = fitText(name, 1088, [30, 26, 22], 2, measure);
    expect(fit.lines).toHaveLength(2);
    expect(fit.lines.join("")).toBe(name);
    for (const line of fit.lines) expect(measure(line, fit.size)).toBeLessThanOrEqual(1088);
  });

  it("ellipsizes only when nothing fits", () => {
    const fit = fitText("x".repeat(100), 100, [20, 10], 2, measure);
    expect(fit.lines).toEqual(["x".repeat(10), `${"x".repeat(9)}…`]);
  });
});
