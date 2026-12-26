# Contributing to Brimline

Thank you for your interest in Brimline! Bug reports, ideas, new provider plugins, documentation fixes and code are all welcome.

Brimline is released under the [PolyForm Shield 1.0.0](LICENSE) license. By contributing, you license your contribution under that license and also under the MIT license to Thanaël Fontaine, so that he can use it in his own products too, paid ones included. You confirm that you have the right to contribute it. You also agree to follow the [code of conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Report a bug:** open an issue with what you did, what you expected, what happened, your macOS version and the Brimline version. **Never paste a token, a cookie or an account's private data**: use fictitious data.
- **Suggest a feature or a provider:** open an issue describing the need first, before writing code, so we can agree on the approach.
- **Security issue:** do **not** open a public issue, see [SECURITY.md](SECURITY.md).

## Rules for changes

- One pull request per change, with what it does and how it was tested.
- `python3 scripts/check_text.py` must pass: no em or en dash, no personal data (home paths, personal email addresses) in tracked files. It needs PyYAML for the structure check of the workflows, and fails without it: `pip install --require-hashes --only-binary :all: -r scripts/requirements-check.txt`.
- The CI runs on the runners hosted by GitHub (`macos-latest`), pull requests from forks included: every `runs-on` is one GitHub-hosted label and every action is pinned by a full commit SHA (`check_text.py` fails otherwise, on a self-hosted runner, and on any workflow form it cannot check). A local action (`uses: ./<path>`) must point to a tracked `action.yml` or `action.yaml` that is a composite action and passes the same checks: a missing, unreadable or unpinned target fails.
- No expression `${{ ... }}` in a `run:` script of a workflow: pass the value through `env:` (`check_text.py` fails otherwise).
- The CI looks for secrets in the history with [gitleaks](https://github.com/gitleaks/gitleaks), and a finding fails the pull request (by hand: `scripts/scan_secrets.sh gitleaks`). A real secret is revoked at once, removing it from the files is not enough: it stays in the history. A made up value used by a test should not look like a token (build it when the test runs); if one is already committed, add its fingerprint, and only its fingerprint, to `.gitleaksignore` with a comment saying why it is fake.
- A provider plugin only **reads** the credentials its tool already stores: it never refreshes, rewrites or moves them, and never writes a token to a log or a file.
- Every user-visible change gets a line in the `[Unreleased]` section of [CHANGELOG.md](CHANGELOG.md).
