#!/bin/bash
# Run SQL on the Supabase project via the Management API.  Usage: scripts/sql.sh file.sql | scripts/sql.sh -e "select 1"
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; source .env; set +a
REF="${SUPABASE_REF_OVERRIDE:-dcokgnljkrngpezeffxe}"
if [ "$1" = "-e" ]; then Q="$2"; else Q="$(cat "$1")"; fi
python3 -c 'import json,sys; print(json.dumps({"query": sys.argv[1]}))' "$Q" | \
curl -sS -w "\nHTTP %{http_code}\n" -X POST "https://api.supabase.com/v1/projects/$REF/database/query" \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" -H "Content-Type: application/json" -A "china-trek-setup" --data-binary @-
