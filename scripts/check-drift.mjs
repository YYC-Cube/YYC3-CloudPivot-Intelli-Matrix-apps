#!/usr/bin/env node
// YYC³ 家族共享件漂移巡检（00 报告中期清单 ⑩ · 2026-11-07）
// 规则：包化件以 packages/ 为唯一事实源，应用侧副本（九应用未迁移态）md5 必须与包一致；
//       admin 已迁移（无副本），其缺省不算漂移。
// 用法: node scripts/check-drift.mjs [--quiet]   退出码 0=一致 1=漂移
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, basename } from "node:path";

const root = process.cwd();
const md5 = (f) => createHash("md5").update(readFileSync(f)).digest("hex");
const quiet = process.argv.includes("--quiet");

// 包事实源清单（P2 Stage-A 落地集）
const sharedFiles = readdirSync(join(root, "packages/shared/src/types"))
  .filter((f) => f.endsWith(".ts"))
  .map((f) => ({ cat: "types", name: f, pkg: join("packages/shared/src/types", f), app: join("src/app/types", f) }));
const sharedExtra = [
  { cat: "lib", name: "config-validator.ts", pkg: "packages/shared/src/lib/config-validator.ts", app: "src/app/lib/config-validator.ts" },
  { cat: "lib", name: "yyc3-icons.ts", pkg: "packages/shared/src/lib/yyc3-icons.ts", app: "src/app/lib/yyc3-icons.ts" },
  { cat: "ipc", name: "ipc-types.ts", pkg: "packages/shared/src/shared/ipc-types.ts", app: "src/shared/ipc-types.ts" },
];
const dbFiles = readdirSync(join(root, "packages/database/src"))
  .filter((f) => f.endsWith(".ts") && f !== "index.ts" && !["database-types.ts", "storage.ts"].includes(f))
  .map((f) => ({ cat: "database", name: f, pkg: join("packages/database/src", f), app: join("src/database", f) }));

const APPS = readdirSync(join(root, "apps")).filter((n) => n.startsWith("yyc3-"));
const expectNoCopy = new Set(APPS); // P2 Stage-B 完成：十应用全部迁移，副本缺失 = 正常态
// 已知差白名单（非事故漂移，迁移时随副本删除一并消解）：
// DatabaseAdapter.ts 包正本已改写领域类型导入（@yyc3/shared 子路径），九应用旧副本保留原相对导入
const KNOWN_DELTA = new Set(["src/database/DatabaseAdapter.ts"]);

let drifted = 0, checked = 0, missingExpected = 0;
for (const app of APPS) {
  const migrated = expectNoCopy.has(app);
  for (const item of [...sharedFiles, ...sharedExtra, ...dbFiles]) {
    const appFile = join(root, "apps", app, item.app);
    checked++;
    if (!existsSync(appFile)) {
      if (!migrated) { missingExpected++; console.error(`✗ ${app} 缺副本 ${item.app}（未迁移应用不应缺件）`); }
      else { checked--; } // 已迁移应用副本缺失 = 正常态，不计检查项
      continue;
    }
    if (md5(appFile) !== md5(join(root, item.pkg))) {
      if (KNOWN_DELTA.has(item.app)) continue;
      drifted++;
      if (!quiet) console.error(`⚠ 漂移 ${app} ${item.app}`);
    }
  }
}
console.log(`巡检 ${checked} 组 · 漂移 ${drifted} · 未迁移应用缺件 ${missingExpected}`);
process.exit(drifted === 0 && missingExpected === 0 ? 0 : 1);
