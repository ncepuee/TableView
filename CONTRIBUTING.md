# Contributing to Table View

[Guide](wiki/Home.md) · [中文指南](wiki/Home-ZH.md) · [Issue tracker](https://github.com/ncepuee/TableView/issues/new/choose) · [Security](SECURITY.md)

## Start with one change

Use a short-lived branch based on current `main`. For an external contribution, fork first. Describe the intended change in an issue and link it from the pull request. Use fictional fixtures and remove local paths, personal content and settings from screenshots.

```sh
git fetch origin --prune
git switch main
git pull --ff-only origin main
git switch -c fix/caption-spacing
```

Use the same GitHub remote across devices. Before moving machines, commit your reviewed files and push your working branch. Never commit runtime data, raw vault files or credentials. If the working tree is dirty, inspect it before synchronizing. Resolve conflicts with the original changes intact. Avoid force pushes.

## Test

Use Node.js 24. From the repository root run the following commands.

```sh
npm ci
npm audit
npm run lint
npm test
npm run package
npm run verify
```

Check relevant cases from [desktop verification](docs/VERIFICATION.md). Use an isolated sample vault. Confirm that the change still works in Reading view and Live Preview. Record any platform or view you could not test. Include before and after examples for visual changes.

## Review and triage

- Use Conventional Commits, for example `fix: retain caption alignment after renumbering`. Keep one logical change per commit.
- Label incoming issues by type and add `triage`. Request a minimal reproduction, then remove `triage` once assessed. Use `confirmed` after reproduction and link duplicates to their original.
- Open a pull request to `main`. Explain the change, mention any AI assistance and include the tests you ran. A maintainer checks the diff and uses squash merge once all required checks pass.
- Keep the two READMEs and [project Wiki files](wiki/Home.md) in sync. Validate with `node scripts/wiki.mjs`. Follow the [release checklist](RELEASE-CHECKLIST.md) to publish the Wiki and prepare a stable version.

Contributions are distributed under the [MIT license](LICENSE).
