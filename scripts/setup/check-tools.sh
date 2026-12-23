#!/usr/bin/env bash
# Checks that the workspace has the tools this project needs.
# Read-only: it installs and changes nothing.
set -u

missing=0

check() {
  local name="$1"
  shift
  local output
  if output=$("$@" 2>/dev/null); then
    printf 'OK       %-15s %s\n' "$name" "${output%%$'\n'*}"
  else
    printf 'MISSING  %-15s\n' "$name"
    missing=$((missing + 1))
  fi
}

check git            git --version
check docker         docker --version
check docker-compose docker compose version
check docker-engine  docker info --format 'running, version {{.ServerVersion}}'
check terraform      terraform version
check aws            aws --version
check gh             gh --version
check python         python3 --version
check node           node --version
check java           java --version
check go             go version
check gitleaks       gitleaks version
check pre-commit     pre-commit --version

echo
if [ "$missing" -eq 0 ]; then
  echo "All tools are ready."
else
  echo "$missing check(s) failed. See the MISSING lines above."
  exit 1
fi
