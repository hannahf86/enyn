#!/usr/bin/env bash
#
# Applies the schema to a throwaway database twice — it has to be
# re-runnable — and then proves the tenant boundary holds.
#
#   ./test/run.sh                      # uses a local postgres
#   DATABASE_URL=postgres://… ./test/run.sh
#
# Needs a role that can create databases and set role; a local superuser
# is the usual answer. Never point it at anything real: it drops and
# recreates the database named below.

set -euo pipefail
cd "$(dirname "$0")/.."

DB=${DB:-enyn_test}
PSQL=(psql -v ON_ERROR_STOP=1 -X -q)
if [ -n "${DATABASE_URL:-}" ]; then
  ADMIN=("${PSQL[@]}" "$DATABASE_URL")
  TARGET=("${PSQL[@]}" "${DATABASE_URL%/*}/$DB")
else
  ADMIN=("${PSQL[@]}" -d postgres)
  TARGET=("${PSQL[@]}" -d "$DB")
fi

echo "→ recreating $DB"
"${ADMIN[@]}" -c "drop database if exists $DB" >/dev/null
"${ADMIN[@]}" -c "create database $DB"        >/dev/null

echo "→ applying schema"
"${TARGET[@]}" -f test/shim.sql -f supabase/schema.sql 2>&1 | grep -i '^ERROR' && exit 1

echo "→ applying it again (it must be safe to re-run)"
"${TARGET[@]}" -f test/shim.sql -f supabase/schema.sql 2>&1 | grep -i '^ERROR' && exit 1

echo "→ tenancy"
if ! out=$("${TARGET[@]}" -f test/tenancy.sql 2>&1); then
  echo "$out" | grep -E 'FAIL|ERROR' || echo "$out" | tail -20
  exit 1
fi
echo "$out" | grep -c 'ok:' | xargs printf '   %s assertions passed\n'

echo "→ seed, three times (it has to be safe to re-run)"
"${TARGET[@]}" -f supabase/seed.sql >/dev/null
"${TARGET[@]}" -q -c "insert into auth.users (id, email) values (gen_random_uuid(), 'demo@example.com') on conflict do nothing" >/dev/null
"${TARGET[@]}" -tAc "select public.bootstrap_workspace('Demo Studio','demo','demo@example.com','HF')" >/dev/null
for _ in 1 2 3; do seeded=$("${TARGET[@]}" -tAc "select public.seed_demo('demo@example.com')"); done
echo "   $seeded"

echo "→ health"
"${TARGET[@]}" -c 'select * from public.enyn_health'

echo "✓ all good"
