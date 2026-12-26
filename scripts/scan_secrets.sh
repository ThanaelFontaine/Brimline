#!/bin/sh
# Looks for secrets in the history of the checked out commit, with gitleaks. The Checks workflow
# runs it on every pull request and every push to main; by hand: scripts/scan_secrets.sh gitleaks
# Exit code: 0 nothing found, 3 a secret was found, anything else is an error.
#
# - "remerge" also reads what a merge commit adds by itself (a conflict resolution), which the
#   "git log -p" of gitleaks does not show otherwise.
# - The rules are the default ones of gitleaks, whatever the repository holds (.gitleaks.toml),
#   and a "gitleaks:allow" comment changes nothing. The only way to set a finding aside is its
#   fingerprint in .gitleaksignore.
set -eu
gitleaks="${1:?usage: scripts/scan_secrets.sh <gitleaks> [repository]}"
repository="${2:-.}"

if [ "$(git -C "$repository" rev-parse --is-shallow-repository)" != "false" ]; then
  echo "scan_secrets: the history of $repository is incomplete (shallow clone)" >&2
  exit 2
fi

unset GITLEAKS_CONFIG
GITLEAKS_CONFIG_TOML='[extend]
useDefault = true'
export GITLEAKS_CONFIG_TOML

exec "$gitleaks" git "$repository" --log-opts="--diff-merges=remerge HEAD" \
  --gitleaks-ignore-path="$repository" --ignore-gitleaks-allow \
  --redact --no-banner --verbose --exit-code 3
