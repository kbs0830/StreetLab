import { describe, expect, it } from "vitest";
import { staggerLabels } from "./label-layout";

const row = (count: number, pitch: number, width: number) =>
  Array.from({ length: count }, (_, i) => ({ center: i * pitch, width }));

describe("staggerLabels", () => {
  it("keeps one line when there is room", () => {
    expect(staggerLabels(row(3, 50, 30), 3)).toEqual([0, 0, 0]);
  });

  it("alternates levels for crowded neighbours", () => {
    expect(staggerLabels(row(4, 18, 30), 3)).toEqual([0, 1, 0, 1]);
  });

  it("drops a label instead of drawing it over another one", () => {
    expect(staggerLabels(row(4, 5, 30), 3)).toEqual([0, 1, 2, null]);
  });
});
