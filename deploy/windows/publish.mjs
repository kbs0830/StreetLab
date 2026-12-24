// 建置掛在 /street 的版本、放進 .release/、試跑過才切換。不需要管理員權限。
//   node deploy/windows/publish.mjs
// 執行中的 run-street.ps1 看到 .release/current.txt 改變，就會自己換成新版；
// 要退版，把 current.txt 改回 .release/ 裡的舊資料夾名稱即可。
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE_PATH = "/street";
const SITE_ORIGIN = "https://traffic.kbs0830.com";
const TEST_PORT = "3401";
const KEEP = 3;

const repo = path.resolve(import.meta.dirname, "../..");
const releases = path.join(repo, ".release");
const git = (...args) => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();

if (git("status", "--porcelain")) throw new Error("有未提交的變更，先 commit 再發佈");
const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const name = `${stamp}-${git("rev-parse", "--short", "HEAD")}`;
const target = path.join(releases, name);

execFileSync(process.execPath, [path.join(repo, "node_modules/next/dist/bin/next"), "build"], {
  cwd: repo,
  stdio: "inherit",
  env: { ...process.env, BASE_PATH, NEXT_PUBLIC_SITE_URL: SITE_ORIGIN },
});

copyStandalone(path.join(repo, ".next/standalone"), target);
fs.cpSync(path.join(repo, ".next/static"), path.join(target, ".next/static"), { recursive: true });
await smokeTest(target);

const pointer = path.join(releases, "current.txt");
fs.writeFileSync(`${pointer}.tmp`, name);
fs.renameSync(`${pointer}.tmp`, pointer);
console.log(`已切換到 ${name}`);

const old = fs
  .readdirSync(releases, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && /^\d{14}-[0-9a-f]+$/.test(entry.name))
  .map((entry) => entry.name)
  .sort()
  .slice(0, -KEEP);
for (const dir of old) {
  // 舊版可能還在執行中，刪不掉就留到下次
  try {
    fs.rmSync(path.join(releases, dir), { recursive: true });
  } catch (error) {
    console.warn(`舊版 ${dir} 沒刪掉：${error.message}`);
  }
}

/** pnpm 的 node_modules 靠連結運作；連結要改指到新位置，直接複製會少套件或仍指向原本的資料夾 */
function copyStandalone(from, to) {
  const links = [];
  const walk = (dir) => {
    fs.mkdirSync(path.join(to, path.relative(from, dir)), { recursive: true });
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const source = path.join(dir, entry.name);
      const copy = path.join(to, path.relative(from, source));
      if (entry.isSymbolicLink()) {
        const inside = path.relative(from, fs.realpathSync(source));
        if (inside.startsWith("..") || path.isAbsolute(inside)) {
          throw new Error(`連結指到輸出資料夾外面：${source}`);
        }
        links.push([path.join(to, inside), copy]);
      } else if (entry.isDirectory()) walk(source);
      else fs.copyFileSync(source, copy);
    }
  };
  walk(from);
  for (const [linkTarget, link] of links) fs.symlinkSync(linkTarget, link, "junction");
}

async function smokeTest(dir) {
  const server = spawn(process.execPath, ["server.js"], {
    cwd: dir,
    stdio: "inherit",
    env: { ...process.env, NODE_ENV: "production", HOSTNAME: "127.0.0.1", PORT: TEST_PORT },
  });
  try {
    const origin = `http://127.0.0.1:${TEST_PORT}`;
    const deadline = Date.now() + 20_000;
    let home;
    while (!home) {
      if (server.exitCode !== null) throw new Error("新版啟動後就結束了");
      home = await fetch(origin + BASE_PATH).catch(() => null);
      if (!home && Date.now() > deadline) throw new Error("新版 20 秒內沒有回應");
      if (!home) await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const html = await home.text();
    if (!home.headers.get("content-security-policy")?.includes("'nonce-")) {
      throw new Error("首頁沒有帶 nonce 的 CSP");
    }
    const script = /src="([^"]+\.js)"/.exec(html)?.[1];
    for (const url of [`${BASE_PATH}/embed`, `${BASE_PATH}/og?w=20&s=sw:2.5,ml:3`, script]) {
      const status = url ? (await fetch(origin + url)).status : "找不到";
      if (status !== 200) throw new Error(`試跑失敗：${url} ${status}`);
    }
    if (home.status !== 200) throw new Error(`試跑失敗：首頁 ${home.status}`);
  } finally {
    server.kill();
  }
}
