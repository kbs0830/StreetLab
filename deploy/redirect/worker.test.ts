import { describe, expect, it } from "vitest";
import worker from "./worker";

const go = (path: string) => {
  const response = worker.fetch(new Request(`https://street.kbs0830.com${path}`));
  expect(response.status).toBe(302);
  return response.headers.get("Location");
};

describe("舊網址轉址", () => {
  it("分享連結的參數一字不改", () => {
    const query = "?w=20&s=sw%3A2.5%2Cml%3A3&name=%E5%8D%9A%E6%84%9B%E8%B7%AF&cmp=custom&ch=transit30";
    expect(go(`/${query}`)).toBe(`https://traffic.kbs0830.com/street${query}`);
    expect(go(`/embed${query}`)).toBe(`https://traffic.kbs0830.com/street/embed${query}`);
    expect(go("/og?w=20&s=sw:2.5,ml:3")).toBe(
      "https://traffic.kbs0830.com/street/og?w=20&s=sw:2.5,ml:3",
    );
  });

  it("首頁與各語言路徑", () => {
    expect(go("/")).toBe("https://traffic.kbs0830.com/street");
    expect(go("/en")).toBe("https://traffic.kbs0830.com/street/en");
    expect(go("/ja/embed")).toBe("https://traffic.kbs0830.com/street/ja/embed");
  });

  it("不會被帶到別的網站", () => {
    for (const path of ["//evil.example/x", "/\\evil.example", "/@evil.example"]) {
      expect(new URL(go(path)!).origin).toBe("https://traffic.kbs0830.com");
    }
  });
});
