#!/usr/bin/env bash
# Runs the store's SQL twice (it must be safe to repeat) and checks the access
# rules, in a throwaway local Postgres. Never touches your Supabase project.
set -euo pipefail
cd "$(dirname "$0")/.."
DB="${TEST_DB:-outfitsing_test}"
psql -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
run() { psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$1"; }
run supabase/tests/supabase_stub.sql
for i in 1 2; do for f in supabase/migrations/*.sql; do run "$f"; done; done
run supabase/tests/store_test.sql
