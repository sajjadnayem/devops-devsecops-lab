#!/usr/bin/env bash
# Makes Java 21 the default, because the store's Java services target it.
# The Codespace image includes Java 21, but starts with a newer version.
# Safe to run more than once. Open a new terminal afterwards.
set -euo pipefail

java_major=21
sdkman_dir="${SDKMAN_DIR:-/usr/local/sdkman}"
candidates="$sdkman_dir/candidates/java"

# Newest installed 21.x, so an image update does not break this script
version=$(find "$candidates" -mindepth 1 -maxdepth 1 -type d -name "${java_major}.*" -printf '%f\n' | sort -V | tail -n 1)
if [ -z "$version" ]; then
  echo "Java ${java_major} is not installed in $candidates." >&2
  exit 1
fi

# SDKMAN's own scripts do not support strict mode
set +eu
# shellcheck disable=SC1091
source "$sdkman_dir/bin/sdkman-init.sh"
sdk default java "$version"
set -eu

# Check the result instead of trusting the command
actual=$("$candidates/current/bin/java" -version 2>&1 | head -n 1)
case "$actual" in
  *"\"${java_major}."*) echo "Default Java: $actual" ;;
  *)
    echo "Expected Java ${java_major}, but found: $actual" >&2
    exit 1
    ;;
esac
