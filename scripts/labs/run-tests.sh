#!/usr/bin/env bash
# Runs the automatic tests of every service, one after another, and lists the results.
# Usage: bash scripts/labs/run-tests.sh
set -uo pipefail
cd "$(dirname "$0")/../.."
WORK=$(mktemp -d)
FAILED=0
trap 'docker rm -fv test-postgres >/dev/null 2>&1' EXIT

run() { # run name folder command...
  local name=$1 folder=$2; shift 2
  local start=$SECONDS
  if (cd "$folder" && "$@") >"$WORK/$name.log" 2>&1; then
    echo "PASS  $name ($((SECONDS - start)) s)"
  else
    echo "FAIL  $name ($((SECONDS - start)) s)  log: $WORK/$name.log"
    grep -E 'ERROR|FAIL|Error' "$WORK/$name.log" | head -8 | cut -c1-200
    FAILED=1
  fi
}

python3 -m venv "$WORK/venv"
PY=$WORK/venv/bin/python
"$PY" -m pip install -q $(printf -- '-r %s ' application/{services/{identity,wallet},workers/{notification,fraud}}/requirements-dev.txt) || exit 1
PASSWORD=$(openssl rand -hex 16)
docker run -d --name test-postgres --memory 256m -p 127.0.0.1:35432:5432 \
  -e POSTGRES_PASSWORD="$PASSWORD" postgres:17.12 >/dev/null || exit 1
for _ in $(seq 60); do docker exec test-postgres pg_isready -qh 127.0.0.1 && break; sleep 1; done
for name in identity wallet; do
  docker exec test-postgres psql -qU postgres -c "CREATE ROLE ${name}_user LOGIN PASSWORD '$PASSWORD'" \
    -c "CREATE DATABASE $name OWNER ${name}_user"
done
export RETAIL_IDENTITY_DB_ENDPOINT=127.0.0.1:35432 RETAIL_IDENTITY_DB_PASSWORD=$PASSWORD
export RETAIL_WALLET_DB_ENDPOINT=127.0.0.1:35432 RETAIL_WALLET_DB_PASSWORD=$PASSWORD

echo "Our services"
for path in services/identity services/wallet workers/notification workers/fraud; do
  run "${path#*/}" "application/$path" "$PY" -m pytest -q
done
echo "Imported services"
run checkout application/services/checkout bash -c 'yarn install --immutable && yarn test'
run catalog application/services/catalog go test ./...
run orders application/services/orders ./mvnw -B test
run cart application/services/cart ./mvnw -B test
run ui application/services/ui ./mvnw -B test

echo
if [ "$FAILED" = 0 ]; then echo "ALL TESTS PASSED"; else echo "SOME TESTS FAILED"; fi
exit "$FAILED"
