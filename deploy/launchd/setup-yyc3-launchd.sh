#!/usr/bin/env bash
set -euo pipefail
### YYC³ 十应用家族 · launchd 生产常驻装载脚本（yyc3-22 适配版）
### 生成自 yyc3-77 实况 ~/Library/LaunchAgents/com.yyc3.app.*.server.plist（2026-10-07）
### 用法: bash setup-yyc3-launchd.sh [--no-build]
###   默认先构建十应用——server.mjs 托管各 app 的 dist/，克隆不含 dist，必须先 build
### 环境变量可覆盖:
###   YYC3_APPS_ROOT  应用根目录（默认 <仓库根>/apps，自动探测见下）
###   YYC3_LOG_ROOT   日志根目录（默认 <仓库根>/logs，已 gitignore）
###   YYC3_NODE_BIN   node 绝对路径（默认自动探测；launchd 要求绝对路径）

# 仓库根自动探测（P1-3 · 2026-11-07）：优先 git rev-parse，脚本被拷出仓库时退回路径推算
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel 2>/dev/null || true)"
REPO_ROOT="${REPO_ROOT:-$SCRIPT_DIR/../..}"
APPS_ROOT="${YYC3_APPS_ROOT:-$REPO_ROOT/apps}"
LOG_ROOT="${YYC3_LOG_ROOT:-$REPO_ROOT/logs}"
NODE_BIN="${YYC3_NODE_BIN:-$(command -v node || true)}"
NODE_BIN="${NODE_BIN:-/opt/homebrew/bin/node}"
LA="$HOME/Library/LaunchAgents"
mkdir -p "$LA" "$LOG_ROOT"

echo "▸ 应用根: $APPS_ROOT"
echo "▸ node:   $NODE_BIN"

# label尾 app名 生产端口 额外环境变量
ENTRIES=(
  "ai-family    3620"
  "monitor      3621"
  "ops          3622"
  "dev          3623"
  "admin        3624"
  "music        3625"
  "ai-assistant 3626"
  "gateway      3627"
  "digital-human 3628"
  "comic-drama  3629"
)

extra_env() {
  case "$1" in
    gateway)
      printf '    <key>HOST</key><string>0.0.0.0</string>\n'
      printf '    <key>OLLAMA_HOST</key><string>127.0.0.1</string>\n'
      printf '    <key>OLLAMA_PORT</key><string>11434</string>\n'
      printf '    <key>GW_HOST</key><string>127.0.0.1</string>\n'
      printf '    <key>GW_PORT</key><string>8000</string>\n'
      ;;
    digital-human|comic-drama)
      printf '    <key>HOST</key><string>0.0.0.0</string>\n'
      printf '    <key>OLLAMA_HOST</key><string>127.0.0.1</string>\n'
      printf '    <key>OLLAMA_PORT</key><string>11434</string>\n'
      ;;
  esac
}

if [[ "${1:-}" != "--no-build" ]]; then
  echo "▸ 构建十应用（--no-build 可跳过）"
  while read -r app _; do
    [[ -f "$APPS_ROOT/yyc3-$app/dist/index.html" ]] && { echo "  $app: dist 已在，跳过"; continue; }
    (cd "$APPS_ROOT/yyc3-$app" && pnpm build) && echo "  $app: build ✓"
  done < <(printf '%s\n' "${ENTRIES[@]}")
fi

echo "▸ 生成并装载 plist"
for entry in "${ENTRIES[@]}"; do
  set -- $entry; app="$1"; port="$2"
  app_dir="$APPS_ROOT/yyc3-$app"
  [[ -f "$app_dir/deploy/server.mjs" ]] || { echo "  ✗ 缺 $app_dir/deploy/server.mjs"; exit 1; }
  label="com.yyc3.app.$app.server"
  plist="$LA/$label.plist"
  log="$LOG_ROOT/yyc3-$app-launchd.log"
  {
    echo '<?xml version="1.0" encoding="UTF-8"?>'
    echo '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">'
    echo '<plist version="1.0">'
    echo '<dict>'
    echo "  <key>Label</key><string>$label</string>"
    echo '  <key>ProgramArguments</key>'
    echo '  <array>'
    echo "    <string>$NODE_BIN</string>"
    echo "    <string>$app_dir/deploy/server.mjs</string>"
    echo '  </array>'
    echo '  <key>EnvironmentVariables</key>'
    echo '  <dict>'
    echo "    <key>PORT</key><string>$port</string>"
    extra_env "$app"
    echo '  </dict>'
    echo '  <key>RunAtLoad</key><true/>'
    echo '  <key>KeepAlive</key><true/>'
    echo "  <key>StandardOutPath</key><string>$log</string>"
    echo "  <key>StandardErrorPath</key><string>$log</string>"
    echo '</dict>'
    echo '</plist>'
  } > "$plist"
  launchctl unload "$plist" 2>/dev/null || true
  launchctl load "$plist"
  echo "  $app → :$port 装载 ✓"
done

echo "▸ 冒烟 3620-3629（重试 5 轮）"
for i in 1 2 3 4 5; do
  ok=1
  for entry in "${ENTRIES[@]}"; do
    set -- $entry; port="$2"
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "http://127.0.0.1:$port/" || true)
    [[ "$code" == "200" ]] || { ok=0; echo "  :$port → $code（第 $i 轮）"; }
  done
  [[ $ok == 1 ]] && { echo "✓ 十端口 3620-3629 全 200"; exit 0; }
  sleep 2
done
echo "✗ 有端口未就绪，请查 $LOG_ROOT/*.log"; exit 1
