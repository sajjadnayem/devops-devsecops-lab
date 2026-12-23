# Git Hooks and Branch Protection

| Protection | Runs on | Can be skipped? | Stops |
|---|---|---|---|
| Gitleaks hook | Your machine | Yes, with `--no-verify` | Secrets in a commit |
| GitHub ruleset | GitHub | Only by changing the rule | Direct pushes, force pushes, deletion |

**Start a change**

```bash
git switch main && git pull
git switch -c docs/my-change
```

**Finish a change**

```bash
git add <files>
git commit -m "docs: describe the change"
git push -u origin docs/my-change
```

Then open a pull request on GitHub.

**A secret was committed**

- Not pushed: remove the commit, then commit again without the secret.
- Pushed: revoke the secret first, then clean the history.

**Remember:** "Passed" can also mean that nothing was checked. Check how many bytes were scanned.

More detail: [Workspace and repository protection](../modules/01-project-foundation/workspace-and-repository.md)
