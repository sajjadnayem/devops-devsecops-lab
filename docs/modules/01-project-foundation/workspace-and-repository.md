# Module 01: Workspace and Repository Protection

Covers milestones 1.3 (repository), 1.4 (dev container) and 1.5 (repository protection). Set up and tested on 2026-12-23.

## 1. Overview

- All work runs in a GitHub Codespace. The laptop only needs VS Code and a browser.
- The workspace is described in files, so a new Codespace gets the same tools.
- Secrets are checked before each commit, and `main` only accepts pull requests.

## 2. Concepts

| Term | Meaning |
|---|---|
| Codespace | A Linux virtual machine on GitHub that VS Code connects to |
| Dev container | The container we work in, described by `.devcontainer/devcontainer.json` |
| Git hook | A script Git runs at a set moment, such as before a commit |
| pre-commit | A tool that installs and runs Git hooks from a config file |
| Gitleaks | A scanner that finds passwords, keys and tokens |
| Ruleset | Rules that GitHub enforces on a branch |

## 3. How a change reaches `main`

```mermaid
flowchart LR
    A[Edit on a branch] --> B[git commit]
    B --> C{Gitleaks hook}
    C -->|secret found| X[Commit blocked]
    C -->|clean| D[git push branch]
    D --> E[Pull request]
    E --> F[main]
    B -.->|direct push| G{GitHub ruleset}
    G -->|always| Y[Push rejected]
```

The hook runs in the workspace, and anyone can skip it with `git commit --no-verify`. The ruleset runs on GitHub and cannot be skipped that way. The ruleset does not look for secrets, so a Gitleaks check on GitHub is still needed. It is planned for the CI/CD module.

## 4. Configuration

| File | What it does |
|---|---|
| `.devcontainer/devcontainer.json` | Chooses the image, adds Terraform and the AWS CLI, and runs the two scripts below when a Codespace is created |
| `scripts/setup/install-hooks.sh` | Installs Gitleaks and pre-commit, and turns on the hook |
| `scripts/setup/check-tools.sh` | Checks that every tool is present. It changes nothing |
| `.pre-commit-config.yaml` | Tells pre-commit to run Gitleaks |
| `.gitattributes` | Keeps Linux line endings in scripts edited on Windows |

Important settings:

- `rev:` is a full commit SHA. A tag can be moved to different code, but a SHA cannot.
- `id: gitleaks-system` uses the installed program instead of compiling it.
- `pass_filenames: false` is required. See problem 1 below.
- `sha256sum --check` stops the installation if the download is not the expected file.

The `Protect main` ruleset requires a pull request with 0 approvals, blocks force pushes, blocks deletion, and has no exceptions. Approvals are 0 because GitHub does not let authors approve their own pull requests.

## 5. Commands

```bash
bash scripts/setup/check-tools.sh      # check the workspace
bash scripts/setup/install-hooks.sh    # install or repair the hook
pre-commit run                         # check staged files without committing
gitleaks git --redact .                # scan the whole Git history
```

## 6. What was tested

| Test | Result |
|---|---|
| Tool check in the Codespace | All tools ready |
| Run an nginx container and request its page | `200 OK` |
| Commit a fake AWS key | Blocked, `aws-access-token` |
| Commit a clean file | Allowed |
| Scan the full history | No leaks found |
| Push directly to `main` | Rejected, `GH013` |

Not tested yet: creating a new Codespace from these files, and the force-push and deletion rules.

## 7. Problems and fixes

**1. The hook said "Passed" for a file containing a key.**
pre-commit gave Gitleaks the file name, Gitleaks treated it as a folder, and it scanned 0 bytes. It still reported success. `pass_filenames: false` fixed it. `pre-commit run gitleaks-system --verbose` showed the hidden error.

**2. The Codespace editor stayed empty in one browser.**
Reloading and restarting did not help at first, and it recovered later. The cause is unknown.

**3. A Codespace has its own Git identity.**
It does not use the laptop's settings. Check it before the first commit with `git config user.email`. On a public repository, use the private address from GitHub's email settings.

## 8. Security

- If a real key is ever pushed, revoke it first. Deleting the file leaves the key in the history.
- Test every security check with something it should block.
- GitHub can keep replaced commits reachable by their ID, so rewriting history is not a full removal.

## 9. Quick revision

See [Git hooks and branch protection](../../quick-reference/git-hooks-and-branch-protection.md).
