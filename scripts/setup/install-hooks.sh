#!/usr/bin/env bash
# Installs Gitleaks and pre-commit, then turns on the Git hook.
# Runs automatically when a Codespace is created. Linux x86-64 only.
set -euo pipefail

gitleaks_version=8.30.1
gitleaks_sha256=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
precommit_version=4.7.0

workdir=$(mktemp -d)
trap 'rm -rf "$workdir"' EXIT

archive="gitleaks_${gitleaks_version}_linux_x64.tar.gz"
curl -fsSL --retry 3 -o "$workdir/$archive" \
  "https://github.com/gitleaks/gitleaks/releases/download/v${gitleaks_version}/${archive}"

# Stop if the download is not exactly the file we expect
echo "${gitleaks_sha256}  ${workdir}/${archive}" | sha256sum --check --quiet

tar -xzf "$workdir/$archive" -C "$workdir" gitleaks
sudo install -m 0755 "$workdir/gitleaks" /usr/local/bin/gitleaks

pip install --quiet --disable-pip-version-check "pre-commit==${precommit_version}"
pre-commit install

echo "Gitleaks $(gitleaks version) will now check every commit."
