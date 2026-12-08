#!/bin/bash
# ingest-products.sh — 把新增产品写入当前数据库（默认本机 prisma/dev.db）。
#
# 用法:
#   scripts/ingest-products.sh <company>:<slug> [<company>:<slug> ...]
#   scripts/ingest-products.sh <company>/<slug> ...
#
# 生产环境：CI 部署完成后，在 /opt/apps/HKinsuranceVS 下执行同一脚本；
# 它会自动使用 .next/standalone/node_modules，并在写入前用 SQLite backup API 备份。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ "$#" -eq 0 ]; then
  echo "Usage: $0 <company>:<slug> [<company>:<slug> ...]" >&2
  exit 2
fi

PAIRS=()
for arg in "$@"; do
  arg="${arg/:/ }"
  arg="${arg/\// }"
  read -r company slug <<<"$arg"
  if [ -z "${company:-}" ] || [ -z "${slug:-}" ]; then
    echo "Invalid target: $arg (expected company:slug)" >&2
    exit 2
  fi
  PAIRS+=("$company" "$slug")
done

if [ -d .next/standalone/node_modules ]; then
  export NODE_PATH=".next/standalone/node_modules"
fi

# 本机默认 node 可能是 24，而 better-sqlite3 是按 Node 22 编译的。先探测一次。
NODE_CMD=(node)
if ! node -e 'const D=require("better-sqlite3");new D(":memory:").close()' >/dev/null 2>&1; then
  if command -v npx >/dev/null 2>&1; then
    NODE_CMD=(npx -y node@22)
  else
    echo "better-sqlite3 与当前 Node ABI 不匹配，且找不到 npx；请先切到 Node 22。" >&2
    exit 1
  fi
fi
run_node() { "${NODE_CMD[@]}" "$@"; }

echo "== Preflight"
for ((i = 0; i < ${#PAIRS[@]}; i += 2)); do
  company="${PAIRS[i]}"
  slug="${PAIRS[i + 1]}"
  test -f "data/vectors/$company/$slug.vector.json" || { echo "MISSING vector $company/$slug" >&2; exit 1; }
  test -f "data/vectors/$company/$slug.meta.json" || { echo "MISSING meta $company/$slug" >&2; exit 1; }
done
echo "preflight OK (${#PAIRS[@]} / 2 products)"

DB_PATH="prisma/dev.db"
test -f "$DB_PATH" || { echo "MISSING $DB_PATH" >&2; exit 1; }

STAMP="$(date +%Y%m%d-%H%M%S)"
LOG="/tmp/policy-ingest-$STAMP.log"
: >"$LOG"

echo "== Backup"
run_node -e '
const D = require("better-sqlite3"), fs = require("fs");
const db = new D(process.argv[1]);
const dst = `${process.argv[1]}.bak-${process.argv[2]}`;
db.backup(dst).then(() => {
  console.log(`backup=${dst} size=${fs.statSync(dst).size}`);
  db.close();
}).catch((e) => { console.error(e); process.exit(1); });
' "$DB_PATH" "$STAMP"

echo "== Dry run"
for ((i = 0; i < ${#PAIRS[@]}; i += 2)); do
  company="${PAIRS[i]}"
  slug="${PAIRS[i + 1]}"
  if ! run_node scripts/add-product-from-vector.cjs --company="$company" --slug="$slug" --dry-run >>"$LOG" 2>&1; then
    echo "DRY-RUN FAILED $company/$slug" >&2
    tail -25 "$LOG" >&2
    exit 1
  fi
done
echo "dry run OK"

echo "== Ingest"
for ((i = 0; i < ${#PAIRS[@]}; i += 2)); do
  company="${PAIRS[i]}"
  slug="${PAIRS[i + 1]}"
  echo "-- $company/$slug"
  if ! run_node scripts/add-product-from-vector.cjs --company="$company" --slug="$slug" >>"$LOG" 2>&1; then
    echo "FAILED $company/$slug" >&2
    tail -25 "$LOG" >&2
    exit 1
  fi
done

echo "== Post-check"
run_node -e '
const D = require("better-sqlite3");
const d = new D(process.argv[1], { readonly: true });
console.log("integrity=" + d.pragma("integrity_check", { simple: true }));
const count = (sql) => d.prepare(sql).get().c;
console.log("products=" + count("select count(*) c from products") +
  " published=" + count("select count(*) c from products where isPublished=1") +
  " comparisons=" + count("select count(*) c from comparisons"));
const dup = d.prepare("select slug,count(*) c from products group by slug having c>1").all();
console.log("duplicate_slugs=" + dup.length);
if (dup.length) process.exit(1);
' "$DB_PATH"

echo "log=$LOG"
