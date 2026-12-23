import { describe, expect, it } from "vitest";
import { parseOgDesign } from "./og-model";

const s = "sw:2.5,ml:3,sw:2.5";

describe("parseOgDesign", () => {
  it("accepts a valid design and keeps a Latin name", () => {
    const og = parseOgDesign("12", s, "Main Street");
    expect(og?.latinName).toBe("Main Street");
    expect(og?.design.segments).toHaveLength(3);
    expect(new URLSearchParams(og?.query).get("s")).toBe(s);
  });

  it("never hands CJK text to the image renderer", () => {
    expect(parseOgDesign("12", s, "中正路")?.latinName).toBeNull();
    expect(parseOgDesign("12", s, "Road 中")?.latinName).toBeNull();
  });

  it("caps the name length", () => {
    const og = parseOgDesign("12", s, "a".repeat(5000));
    expect(og?.latinName).toHaveLength(51);
    expect(new URLSearchParams(og?.query).get("name")).toHaveLength(80);
  });

  it("rejects missing, repeated, oversized or invalid params", () => {
    expect(parseOgDesign(undefined, s, undefined)).toBeNull();
    expect(parseOgDesign(["12", "20"], s, undefined)).toBeNull();
    expect(parseOgDesign("999", s, undefined)).toBeNull();
    expect(parseOgDesign("12", "sw:2.5,".repeat(200), undefined)).toBeNull();
  });

  it("falls back to preset only when w/s are not usable", () => {
    const og = parseOgDesign(undefined, undefined, undefined, "khh-20m-after");
    expect(og?.design.name).toBe("高雄 20m 人本改善版");
    expect(new URLSearchParams(og?.query).get("w")).toBe("20");
    expect(parseOgDesign("12", s, undefined, "khh-20m-after")?.design.rowWidthM).toBe(12);
    expect(parseOgDesign(undefined, undefined, undefined, "constructor")).toBeNull();
    expect(parseOgDesign(undefined, undefined, undefined, ["khh-20m-after"])).toBeNull();
  });
});
