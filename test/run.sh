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

# --- Can this file still upgrade a database somebody already has? ----
# Not a hypothetical. The column additions once sat at the END of
# schema.sql while an index that needed one of them was built in the
# middle, which worked on every new database and failed on the only
# real one. The previous version of the schema was too new to catch it,
# so this walks the whole history: every version anyone could have run.
if ! git rev-parse --git-dir >/dev/null 2>&1; then
  # Loudly. A check that skips itself in silence is worth nothing: this
  # one skipped for two runs because git refused the repo's ownership,
  # and the output looked exactly like a pass.
  echo "→ SKIPPED the upgrade check — no usable git history here"
  echo "   (git could not read this repo, so older schemas cannot be fetched)"
else
  echo "→ upgrading a database from each older schema in the history"
  for sha in $(git log --format=%H -- supabase/schema.sql | tail -n +2); do
    short=$(git log -1 --format=%h "$sha")
    old=$(mktemp); git show "$sha:supabase/schema.sql" > "$old"
    "${ADMIN[@]}" -c "drop database if exists ${DB}_up" >/dev/null
    "${ADMIN[@]}" -c "create database ${DB}_up"        >/dev/null
    UP=("${PSQL[@]}" -d "${DB}_up")
    if ! out=$("${UP[@]}" -f test/shim.sql -f "$old" 2>&1); then
      echo "   $short: could not build (skipped — too old to stand up)"
      rm -f "$old"; continue
    fi
    rm -f "$old"
    # Something in it, so the backfills have a workspace to work on.
    "${UP[@]}" -c "insert into auth.users (id, email)
                   values (gen_random_uuid(), 'up@example.com')" >/dev/null 2>&1
    "${UP[@]}" -tAc "select public.bootstrap_workspace('Up','up','up@example.com','HF')" \
      >/dev/null 2>&1
    # Twice: an upgrade you cannot repeat is not one you can trust.
    for _ in 1 2; do
      if ! out=$("${UP[@]}" -f supabase/schema.sql 2>&1); then
        echo "   $short: FAILED to upgrade"
        echo "$out" | grep -iE 'ERROR|LINE' | head -4
        exit 1
      fi
    done
    bad=$("${UP[@]}" -tAc "select count(*) from public.enyn_health where status <> 'ok'")
    if [ "$bad" != "0" ]; then
      echo "   $short: upgraded, but health is not clean"
      "${UP[@]}" -c "select * from public.enyn_health where status <> 'ok'"
      exit 1
    fi
    echo "   $short → ok"
  done
  "${ADMIN[@]}" -c "drop database if exists ${DB}_up" >/dev/null
fi

echo "✓ all good"
