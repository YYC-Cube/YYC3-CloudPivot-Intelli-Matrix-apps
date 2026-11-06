#!/usr/bin/env node
/**
 * YYC³ Digital Human · MiniMax-H3 工作台 — 本地部署服务器
 * ================================================
 * 
 * 功能:
 *   1. 静态文件托管 (Vite build 产物 dist/)
 *   2. Ollama API 反向代理 (/api/v1/llm/ollama/* → localhost:11434/api/*)
 *   3. SPA 路由回退 (所有非 API/非文件路由 → index.html)
 *   4. CORS 全放行 (内网部署)
 *   5. Gzip 压缩 (可选)
 *
 * 零依赖 — 仅使用 Node.js 内置模块 (http, fs, path, url)
 *
 * 用法:
 *   node deploy/server.mjs                    # 默认 0.0.0.0:3628
 *   PORT=8080 node deploy/server.mjs          # 自定义端口
 *   OLLAMA_HOST=192.168.3.10 node deploy/mjs  # 自定义 Ollama 地址
 *
 * 环境变量:
 *   PORT          — 监听端口 (默认 3628)
 *   HOST          — 监听地址 (默认 0.0.0.0, 局域网可访问)
 *   OLLAMA_HOST   — Ollama 主机 (默认 127.0.0.1)
 *   OLLAMA_PORT   — Ollama 端口 (默认 11434)
 *   DIST_DIR      — 静态文件目录 (默认 ../dist, 相对于此脚本)
 */

import http from "node:http";
import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { createReadStream } from "node:fs";
import {
  buildLibrary,
  searchLibrary,
  decodeId,
  okResponse,
  errorResponse,
  SUBSONIC_ERRORS,
} from "./subsonic-library.mjs";

// ============================================================
// 配置
// ============================================================

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = parseInt(process.env.PORT || "3628", 10);
const HOST = process.env.HOST || "0.0.0.0";
const OLLAMA_HOST = process.env.OLLAMA_HOST || "127.0.0.1";
const OLLAMA_PORT = parseInt(process.env.OLLAMA_PORT || "11434", 10);
const DIST_DIR = path.resolve(__dirname, process.env.DIST_DIR || "../dist");

/** Ollama 代理前缀 */
const OLLAMA_PROXY_PREFIX = "/api/v1/llm/ollama";

// ── E1 manifest 真连桥（YYC3-PANEL 后续批）：产线上游就位后以环境变量接入，缺省 503 → 浏览器降级样例 ──
const DH_MANIFEST_UPSTREAM = process.env.DH_MANIFEST_UPSTREAM || "";
const DH_ENGINE_UPSTREAM = process.env.DH_ENGINE_UPSTREAM || "";
const DH_MANIFEST_PROXY_PREFIX = "/api/dh";
const DH_PROXY_TIMEOUT_MS = 6000;

/** MIME 类型映射 */
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js":   "application/javascript; charset=utf-8",
  ".mjs":  "application/javascript; charset=utf-8",
  ".css":  "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png":  "image/png",
  ".jpg":  "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif":  "image/gif",
  ".svg":  "image/svg+xml",
  ".ico":  "image/x-icon",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf":  "font/ttf",
  ".otf":  "font/otf",
  ".map":  "application/json",
  ".webmanifest": "application/manifest+json",
  ".txt":  "text/plain; charset=utf-8",
  ".xml":  "text/xml; charset=utf-8",
};

// ============================================================
// CORS 头 (内网全放行)
// ============================================================

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, Accept, Origin, Api-Key");
  res.setHeader("Access-Control-Max-Age", "86400");
}

// ============================================================
// Ollama 反向代理
// ============================================================

/**
 * E1: 将请求代理到产线上游全 URL（http/https 自适应 · 超时 6s）
 */
function proxyToUpstream(req, res, upstreamUrl, label) {
  let target;
  try {
    target = new URL(upstreamUrl);
  } catch {
    res.writeHead(502, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: `${label} upstream URL invalid` }));
    return;
  }
  const transport = target.protocol === "https:" ? https : http;
  const proxyOptions = {
    hostname: target.hostname,
    port: target.port || (target.protocol === "https:" ? 443 : 80),
    path: `${target.pathname}${target.search}`,
    method: req.method,
    headers: { ...req.headers, host: target.host },
    timeout: DH_PROXY_TIMEOUT_MS,
  };
  delete proxyOptions.headers["origin"];
  delete proxyOptions.headers["referer"];
  const proxyReq = transport.request(proxyOptions, (proxyRes) => {
    res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });
  proxyReq.on("timeout", () => proxyReq.destroy(new Error("upstream timeout")));
  proxyReq.on("error", (err) => {
    if (!res.headersSent) {
      res.writeHead(503, { "Content-Type": "application/json" });
    }
    res.end(JSON.stringify({ ok: false, error: `${label} upstream unreachable`, detail: String(err?.message ?? err) }));
  });
  req.pipe(proxyReq, { end: true });
}

/**
 * 将 /api/v1/llm/ollama/xxx 代理到 http://OLLAMA_HOST:OLLAMA_PORT/api/xxx
 */
function proxyToOllama(req, res, subPath) {
  const ollamaPath = `/api/${subPath}`;
  const ollamaUrl = `http://${OLLAMA_HOST}:${OLLAMA_PORT}${ollamaPath}`;

  const proxyOptions = {
    hostname: OLLAMA_HOST,
    port: OLLAMA_PORT,
    path: ollamaPath,
    method: req.method,
    headers: {
      ...req.headers,
      host: `${OLLAMA_HOST}:${OLLAMA_PORT}`,
    },
  };

  // 移除浏览器自动添加的不需要的头
  delete proxyOptions.headers["origin"];
  delete proxyOptions.headers["referer"];

  const proxyReq = http.request(proxyOptions, (proxyRes) => {
    setCorsHeaders(res);
    res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on("error", (err) => {
    console.error(`[PROXY ERROR] ${req.method} ${ollamaUrl} → ${err.message}`);
    setCorsHeaders(res);
    res.writeHead(502, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      error: "Ollama proxy error",
      message: err.message,
      target: ollamaUrl,
      suggestion: "请确认 Ollama 已启动: ollama serve",
    }));
  });

  // 转发请求体 (POST/PUT)
  req.pipe(proxyReq, { end: true });
}

// ============================================================
// 静态文件服务
// ============================================================

function serveStatic(req, res) {
  const url = new URL(req.url || "/", `http://${HOST}`);
  const urlPath = url.pathname;

  // ── E2 Subsonic 兼容层（先于静态回退）──
  if (urlPath.startsWith("/rest/")) {
    handleSubsonic(req, res, urlPath, url.searchParams)
      .catch((err) => {
        try {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ "subsonic-response": { status: "failed", error: { code: 0, message: err?.message ?? "internal" } } }));
        } catch { /* 已响应 */ }
      });
    return;
  }
  
  // 安全: 防止路径遍历
  const safePath = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, "");
  let filePath = path.join(DIST_DIR, safePath);

  // 检查文件是否存在
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    // 缓存策略: 带 hash 的资源长缓存, 其他短缓存
    const isHashed = /\.[a-f0-9]{8,}\./i.test(path.basename(filePath));
    const cacheControl = isHashed
      ? "public, max-age=31536000, immutable"
      : "public, max-age=60";

    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": cacheControl,
    });
    createReadStream(filePath).pipe(res);
    return true;
  }

  return false;
}

// ============================================================
// SPA 回退 (index.html)
// ============================================================

function serveSPAFallback(req, res) {
  const indexPath = path.join(DIST_DIR, "index.html");
  if (fs.existsSync(indexPath)) {
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
    });
    createReadStream(indexPath).pipe(res);
  } else {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("index.html not found. Did you run `pnpm build`?");
  }
}

// ============================================================
// 请求处理
// ============================================================

// ============================================================
// E2 Subsonic 兼容层 —— /rest/<method>（JSON；鉴权：u 必填）
// ============================================================

const MUSIC_ROOTS = ["public/Music-Mp3", "public/D-Music"].map((r) => path.join(__dirname, "..", r).replace(`${path.join(__dirname, "..")}/`, ""));
const MUSIC_ROOTS_ABS = ["public/Music-Mp3", "public/D-Music"].map((r) => path.join(__dirname, "..", r));
let libraryPromise = null;
function getLibrary() {
  if (!libraryPromise) { libraryPromise = buildLibrary(MUSIC_ROOTS_ABS); }
  return libraryPromise;
}

function sendJson(res, body, code = 200) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function handleSubsonic(req, res, pathname, query) {
  if (!pathname.startsWith("/rest/")) { return false; }
  const method = pathname.slice("/rest/".length);

  // 鉴权：u 必填（p 或 t+s 任意一种；家庭内网场景从简）
  if (!query.get("u")) {
    sendJson(res, errorResponse(SUBSONIC_ERRORS.MISSING_PARAM, "required parameter is missing."), 400);
    return true;
  }
  const fmt = query.get("f") === "xml" ? "xml" : "json";
  const wrap = (data, status = "ok") =>
    fmt === "json"
      ? { "subsonic-response": { status, version: "1.16.1", ...data } }
      : data; // XML 不支持时仍回 JSON（现代客户端均 f=json）

  const lib = await getLibrary();
  const id = query.get("id") || "";

  switch (method) {
    case "ping":
    case "getLicense":
      sendJson(res, { "subsonic-response": { status: "ok", version: "1.16.1", ...(method === "getLicense" ? { license: { valid: true } } : {}) } });
      return true;
    case "getMusicFolders":
      sendJson(res, { "subsonic-response": { status: "ok", version: "1.16.1", musicFolders: { musicFolder: [{ id: "root", name: "家庭曲库" }] } } });
      return true;
    case "getIndexes":
    case "getArtists": {
      const payload = method === "getArtists"
        ? { artists: { artist: lib.artists.map((a) => ({ id: a.id, name: a.name, albumCount: a.albumCount, songCount: a.songCount })) } }
        : { indexes: { index: [{ name: "全部", artist: lib.artists.map((a) => ({ id: a.id, name: a.name })) }] } };
      sendJson(res, { "subsonic-response": { status: "ok", version: "1.16.1", ...payload } });
      return true;
    }
    case "getMusicDirectory": {
      const dir = decodeId(id);
      const al = dir ? lib.albums.find((a) => a.id === id) : null;
      if (al) {
        const songs = lib.tracks.filter((t) => t.albumId === id).map((t) => ({
          id: t.id, parent: t.albumId, title: t.title, artist: t.artist, album: t.album,
          isDir: false, suffix: t.suffix, contentType: t.contentType, size: t.size,
        }));
        sendJson(res, { "subsonic-response": { status: "ok", version: "1.16.1", directory: { id, name: al.title, child: songs } } });
      } else {
        const ar = dir ? lib.artists.find((a) => a.id === id) : null;
        if (ar) {
          const children = lib.albums.filter((a) => a.artistId === id).map((a) => ({ id: a.id, title: a.title, album: a.title, artist: a.artist, isDir: true }));
          sendJson(res, { "subsonic-response": { status: "ok", version: "1.16.1", directory: { id, name: ar.name, child: children } } });
        } else {
          sendJson(res, { "subsonic-response": { status: "failed", version: "1.16.1", error: { code: SUBSONIC_ERRORS.NOT_FOUND, message: "directory not found" } } });
        }
      }
      return true;
    }
    case "search2":
    case "search3": {
      const hit = searchLibrary(lib, query.get("query") || "");
      const songShape = (t) => ({ id: t.id, parent: t.albumId, title: t.title, artist: t.artist, album: t.album, isDir: false, suffix: t.suffix, contentType: t.contentType, size: t.size });
      const payload = method === "search2"
        ? { searchResult2: { artist: hit.artists.map((a) => ({ id: a.id, name: a.name })), album: hit.albums.map((a) => ({ id: a.id, title: a.title, artist: a.artist })), song: hit.songs.map(songShape) } }
        : { searchResult3: { artist: hit.artists.map((a) => ({ id: a.id, name: a.name, albumCount: a.albumCount, songCount: a.songCount })), album: hit.albums.map((a) => ({ id: a.id, title: a.title, artist: a.artist, songCount: a.songCount })), song: hit.songs.map(songShape) } };
      sendJson(res, { "subsonic-response": { status: "ok", version: "1.16.1", ...payload } });
      return true;
    }
    case "stream":
    case "download": {
      const rel = decodeId(id);
      const abs = rel ? path.join(process.cwd(), "public", rel) : "";
      const inside = MUSIC_ROOTS_ABS.some((root) => abs.startsWith(root));
      if (!rel || !inside || !fs.existsSync(abs)) {
        sendJson(res, { "subsonic-response": { status: "failed", version: "1.16.1", error: { code: SUBSONIC_ERRORS.NOT_FOUND, message: "track not found" } } }, 404);
        return true;
      }
      const stat = fs.statSync(abs);
      const contentType = ({ ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".mp4": "video/mp4", ".flac": "audio/flac", ".ogg": "audio/ogg", ".wav": "audio/wav" })[path.extname(abs).toLowerCase()] ?? "application/octet-stream";
      const range = req.headers.range;
      if (range) {
        const m = range.match(/bytes=(\d+)-(\d*)/);
        const start = m ? parseInt(m[1], 10) : 0;
        const end = m && m[2] ? parseInt(m[2], 10) : stat.size - 1;
        res.writeHead(206, {
          "Content-Type": contentType,
          "Content-Range": `bytes ${start}-${end}/${stat.size}`,
          "Accept-Ranges": "bytes",
          "Content-Length": end - start + 1,
        });
        createReadStream(abs, { start, end }).pipe(res);
      } else {
        res.writeHead(200, { "Content-Type": contentType, "Content-Length": stat.size, "Accept-Ranges": "bytes" });
        createReadStream(abs).pipe(res);
      }
      return true;
    }
    case "getCoverArt":
      sendJson(res, { "subsonic-response": { status: "failed", version: "1.16.1", error: { code: SUBSONIC_ERRORS.NOT_FOUND, message: "cover not available" } } }, 404);
      return true;
    default:
      sendJson(res, { "subsonic-response": { status: "failed", version: "1.16.1", error: { code: SUBSONIC_ERRORS.GENERIC, message: `unknown method: ${method}` } } }, 404);
      return true;
  }
}

const server = http.createServer((req, res) => {
  const method = req.method || "GET";
  const url = new URL(req.url || "/", `http://${HOST}`);
  const urlPath = url.pathname;

  // ── E2 Subsonic 兼容层（先于静态回退）──
  if (urlPath.startsWith("/rest/")) {
    handleSubsonic(req, res, urlPath, url.searchParams)
      .catch((err) => {
        try {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ "subsonic-response": { status: "failed", error: { code: 0, message: err?.message ?? "internal" } } }));
        } catch { /* 已响应 */ }
      });
    return;
  }

  // ── CORS 预检 ──
  if (method === "OPTIONS") {
    setCorsHeaders(res);
    res.writeHead(204);
    res.end();
    return;
  }

  // ── Ollama 代理 ──
  if (urlPath.startsWith(OLLAMA_PROXY_PREFIX)) {
    const subPath = urlPath.slice(OLLAMA_PROXY_PREFIX.length).replace(/^\//, "");
    setCorsHeaders(res);
    proxyToOllama(req, res, subPath);
    const ts = new Date().toISOString().slice(11, 19);
    console.log(`[${ts}] PROXY ${method} ${urlPath} → ollama:${OLLAMA_PORT}/api/${subPath}`);
    return;
  }

  // ── E1 manifest 真连桥：/api/dh/manifest · /api/dh/engine ──
  if (urlPath === "/api/dh/manifest" || urlPath === "/api/dh/engine") {
    const isManifest = urlPath === "/api/dh/manifest";
    const upstream = isManifest ? DH_MANIFEST_UPSTREAM : DH_ENGINE_UPSTREAM;
    setCorsHeaders(res);
    if (!upstream) {
      res.writeHead(503, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: `${isManifest ? "DH_MANIFEST_UPSTREAM" : "DH_ENGINE_UPSTREAM"} 未配置（样例降级由前端接管）` }));
    } else {
      proxyToUpstream(req, res, upstream, isManifest ? "manifest" : "engine");
      const ts = new Date().toISOString().slice(11, 19);
      console.log(`[${ts}] PROXY ${method} ${urlPath} → 产线上游`);
    }
    return;
  }

  // ── 静态文件 ──
  if (serveStatic(req, res)) {
    return;
  }

  // ── SPA 回退 ──
  serveSPAFallback(req, res);
});

// ============================================================
// 启动
// ============================================================

server.listen(PORT, HOST, () => {
  const interfaces = getNetworkInterfaces();
  
  console.log("");
  console.log("  ╔══════════════════════════════════════════════════════════╗");
  console.log("  ║  YYC³ Digital Human · MiniMax-H3 工作台 · Local Deploy Server    ║");
  console.log("  ╚══════════════════════════════════════════════════════════╝");
  console.log("");
  console.log(`  📂 静态文件:   ${DIST_DIR}`);
  console.log(`  🔗 Ollama 代理: ${OLLAMA_PROXY_PREFIX}/* → http://${OLLAMA_HOST}:${OLLAMA_PORT}/api/*`);
  console.log("");
  console.log("  🌐 访问地址:");
  console.log(`     Local:   http://localhost:${PORT}`);
  for (const addr of interfaces) {
    console.log(`     Network: http://${addr}:${PORT}`);
  }
  console.log("");
  console.log("  📡 Ollama 端点测试:");
  console.log(`     curl http://localhost:${PORT}${OLLAMA_PROXY_PREFIX}/tags`);
  console.log(`     curl -X POST http://localhost:${PORT}${OLLAMA_PROXY_PREFIX}/chat \\`);
  console.log(`       -H 'Content-Type: application/json' \\`);
  console.log(`       -d '{"model":"qwen2.5:7b","messages":[{"role":"user","content":"hi"}],"stream":false}'`);
  console.log("");
  console.log("  按 Ctrl+C 停止服务器");
  console.log("");
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n  🛑 服务器已停止\n");
  process.exit(0);
});

process.on("SIGTERM", () => {
  server.close(() => process.exit(0));
});

// ============================================================
// 工具函数
// ============================================================

function getNetworkInterfaces() {
  const addrs = [];
  try {
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) {
      for (const net of nets[name] || []) {
        if (net.family === "IPv4" && !net.internal) {
          addrs.push(net.address);
        }
      }
    }
  } catch {
    addrs.push("192.168.3.x");
  }
  return addrs;
}