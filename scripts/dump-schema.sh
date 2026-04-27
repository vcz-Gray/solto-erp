#!/usr/bin/env bash
# Supabase 라이브 DB 메타데이터 덤프 → JSON
# 사용: source .env && ./scripts/dump-schema.sh > /tmp/schema.json
set -euo pipefail

PROJECT_REF="xkjcrqbaphkcfnocbwhe"
API="https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query"

run_sql() {
  curl -s -X POST "$API" \
    -H "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN}" \
    -H "Content-Type: application/json" \
    --data-raw "$(jq -nc --arg q "$1" '{query:$q}')"
}

# 한 번에 다 모음 — JSON 객체로
jq -n \
  --argjson tables    "$(run_sql "
    SELECT
      c.relname AS table_name,
      obj_description(c.oid, 'pg_class') AS table_comment,
      pg_total_relation_size(c.oid) AS size_bytes
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
    ORDER BY c.relname
  ")" \
  --argjson columns   "$(run_sql "
    SELECT
      c.table_name,
      c.column_name,
      c.ordinal_position,
      c.data_type,
      c.udt_name,
      c.character_maximum_length,
      c.numeric_precision,
      c.numeric_scale,
      c.is_nullable,
      c.column_default,
      pgd.description AS column_comment
    FROM information_schema.columns c
    LEFT JOIN pg_statio_all_tables st ON st.schemaname = c.table_schema AND st.relname = c.table_name
    LEFT JOIN pg_description pgd ON pgd.objoid = st.relid AND pgd.objsubid = c.ordinal_position
    WHERE c.table_schema = 'public'
    ORDER BY c.table_name, c.ordinal_position
  ")" \
  --argjson pkeys     "$(run_sql "
    SELECT tc.table_name, kcu.column_name, kcu.ordinal_position
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON kcu.constraint_name = tc.constraint_name AND kcu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_schema = 'public'
    ORDER BY tc.table_name, kcu.ordinal_position
  ")" \
  --argjson fkeys     "$(run_sql "
    SELECT
      tc.table_name,
      kcu.column_name,
      ccu.table_name AS ref_table,
      ccu.column_name AS ref_column,
      rc.delete_rule,
      rc.update_rule,
      tc.constraint_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON kcu.constraint_name = tc.constraint_name AND kcu.table_schema = tc.table_schema
    JOIN information_schema.constraint_column_usage ccu
      ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
    JOIN information_schema.referential_constraints rc
      ON rc.constraint_name = tc.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
    ORDER BY tc.table_name, kcu.column_name
  ")" \
  --argjson uniques   "$(run_sql "
    SELECT tc.table_name, tc.constraint_name, kcu.column_name, kcu.ordinal_position
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON kcu.constraint_name = tc.constraint_name AND kcu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'UNIQUE' AND tc.table_schema = 'public'
    ORDER BY tc.table_name, tc.constraint_name, kcu.ordinal_position
  ")" \
  --argjson checks    "$(run_sql "
    SELECT tc.table_name, tc.constraint_name, cc.check_clause
    FROM information_schema.table_constraints tc
    JOIN information_schema.check_constraints cc
      ON cc.constraint_name = tc.constraint_name AND cc.constraint_schema = tc.table_schema
    WHERE tc.constraint_type = 'CHECK' AND tc.table_schema = 'public'
      AND cc.check_clause NOT LIKE '%IS NOT NULL%'
    ORDER BY tc.table_name, tc.constraint_name
  ")" \
  --argjson indexes   "$(run_sql "
    SELECT
      schemaname, tablename, indexname, indexdef
    FROM pg_indexes
    WHERE schemaname = 'public'
    ORDER BY tablename, indexname
  ")" \
  --argjson enums     "$(run_sql "
    SELECT t.typname AS enum_name, e.enumlabel AS value, e.enumsortorder
    FROM pg_type t
    JOIN pg_enum e ON e.enumtypid = t.oid
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
    ORDER BY t.typname, e.enumsortorder
  ")" \
  '{tables:$tables, columns:$columns, pkeys:$pkeys, fkeys:$fkeys, uniques:$uniques, checks:$checks, indexes:$indexes, enums:$enums}'
