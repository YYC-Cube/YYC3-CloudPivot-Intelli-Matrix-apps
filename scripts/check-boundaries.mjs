#!/usr/bin/env node
// YYC³ 虚拟包边界校验（Packages P1 · 2026-11-07）
// 规则（总纲 §1.4 单向依赖 + 家族红线「禁止业务模块交叉引用」的 P1 落地）：
//   apps/yyc3-<a>/** 的相对导入不得解析出本应用根目录（即禁止跨应用引用
//   与逃逸到 apps 外部）；@ 别名映射在应用内部不受影响。
// 说明：dependency-cruiser 全量依赖图门禁随 P3 包化接入；当前全复制态的
// 规则面仅「跨应用禁止」一条，用零依赖扫描器满足 CI 时延要求。
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join, dirname, resolve, sep } from "node:path";

const root = process.cwd();
const appsDir = join(root, "apps");
const EXTS = [".ts", ".tsx", ".js", ".jsx", ".mjs"];
const SCAN_DIRS = ["src", "electron", "cli"];
// 相对导入（./ ../）；动态 import 与 require 与静态 import/export-from 同抓
const REL_IMPORT_RE = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*)["'](\.\.?\/[^"']+)["']/g;

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...walk(p));
    else if (EXTS.some((e) => name.endsWith(e))) out.push(p);
  }
  return out;
}

let violations = 0;
let scanned = 0;
for (const app of readdirSync(appsDir).filter((n) => n.startsWith("yyc3-"))) {
  const appRoot = join(appsDir, app);
  for (const sub of SCAN_DIRS) {
    const dir = join(appRoot, sub);
    let files;
    try {
      files = walk(dir);
    } catch {
      continue; // 无该子目录的应用（如无 cli/）
    }
    for (const file of files) {
      const lines = readFileSync(file, "utf8").split("\n");
      for (let i = 0; i < lines.length; i++) {
        REL_IMPORT_RE.lastIndex = 0;
        let m;
        while ((m = REL_IMPORT_RE.exec(lines[i])) !== null) {
          scanned++;
          const target = resolve(dirname(file), m[1]);
          if (!target.startsWith(appRoot + sep)) {
            violations++;
            console.error(
              `✗ 跨边界导入 ${relative(root, file)}:${i + 1} → ${m[1]}（解析出应用根 ${app}）`
            );
          }
        }
      }
    }
  }
}
console.log(`扫描 ${scanned} 处相对导入 · 违规 ${violations} 处`);
process.exit(violations === 0 ? 0 : 1);
