#!/usr/bin/env bash
# YYC³ 多环境闭环提示词体系 · 自检脚本
# 用法：bash tools/prompt-lint.sh
# 检查项：front matter / 版本记录 / 相对链接 / 指令头 / 禁用话术 / 裸用存量术语

set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FAIL=0
WARN=0

fail() { echo "  ❌ $1"; FAIL=$((FAIL + 1)); }
warn() { echo "  ⚠️  $1"; WARN=$((WARN + 1)); }

echo "== YYC³ 提示词体系自检 =="
echo "目录：$ROOT"
echo

# 1. front matter 与版本记录
echo "[1/6] front matter / 版本记录"
while IFS= read -r f; do
  rel="${f#$ROOT/}"
  first="$(head -n 1 "$f")"
  if [ "$first" != "---" ]; then
    fail "$rel 缺少 YAML front matter（首行应为 ---）"
  fi
  if ! grep -q '^## 版本记录' "$f"; then
    warn "$rel 缺少「## 版本记录」段"
  fi
done < <(find "$ROOT" -name '*.md' -type f | sort)

# 2. 相对链接有效性
echo "[2/6] 相对链接"
while IFS= read -r f; do
  rel="${f#$ROOT/}"
  dir="$(dirname "$f")"
  links="$(grep -oE '\]\([^)]+\)' "$f" 2>/dev/null | sed -E 's/^\]\(//; s/\)$//' || true)"
  [ -z "$links" ] && continue
  while IFS= read -r link; do
    [ -z "$link" ] && continue
    case "$link" in
      http*|mailto:*|\#*|'') continue ;;
    esac
    target="${link%%#*}"
    if [ ! -e "$dir/$target" ]; then
      fail "$rel → 断链：$link"
    fi
  done <<< "$links"
done < <(find "$ROOT" -name '*.md' -type f | sort)

# 3. 模板类文件必须含指令头
echo "[3/6] 指令头（模板层）"
while IFS= read -r f; do
  rel="${f#$ROOT/}"
  if ! grep -qE '\[ENV:(L|P|U|R|D|\{)' "$f"; then
    fail "$rel 未包含 [ENV:…] 指令头示例"
  fi
done < <(find "$ROOT/60-模板层" -name '*.md' -type f | sort)

# 4. 非法指令头取值
echo "[4/6] 指令头取值合法性"
if grep -rnoE '\[(MODE|DEPTH|GATE):[^]]+\]' "$ROOT" --include='*.md' \
  | grep -vE '\[MODE:(takeover|build|verify|ship|rescue|refactor|teach|\{)|\]' \
  | grep -vE '\[DEPTH:(T0|T1|T2|T3|\{)|\]' \
  | grep -vE '\[GATE:(on|off|\{)|\]' ; then
  fail "存在非法 MODE/DEPTH/GATE 取值（见上）"
fi

# 5. 禁用话术（无来源的模糊断言）
echo "[5/6] 禁用话术"
while IFS= read -r line; do
  rel="${line%%:*}"
  warn "模糊断言：${line#$ROOT/}"
done < <(grep -rn '应该没问题\|通常不会\|业界共识\|众所周知' "$ROOT" --include='*.md' \
  | grep -v '禁用\|禁止\|替换\|反例\|不要用\|推断\|FAIL\|🟡' | sort)

# 6. 裸用存量术语（引用/映射/裁决处不算违规）
echo "[6/6] 术语一致性"
while IFS= read -r line; do
  warn "裸用术语：${line#$ROOT/}"
done < <(grep -rn '三要素\|六要素' "$ROOT" --include='*.md' \
  | grep -v '映射\|RTC-COF\|轻量\|存量\|裁决\|统一\|收敛\|「\|A 卷\|B 卷\|角色/目标' | sort)

echo
echo "== 结果：FAIL=$FAIL  WARN=$WARN =="
[ "$FAIL" -eq 0 ] && echo "✅ 通过（无阻断项）" || echo "❌ 存在阻断项，请修复后重跑"
exit "$FAIL"
