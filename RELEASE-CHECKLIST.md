# Release checklist

## Before merging

- [ ] Fetch the latest remote refs. Confirm the release issue and focused PR, clean working tree, source licenses and local configuration exclusions.
- [ ] Set the version in `manifest.json`. Match the package, lockfile, versions map, READMEs, release notes and changelog. Keep the plugin ID stable.
- [ ] Follow [the local checks](CONTRIBUTING.md#test), inspect the ZIP file list and repeat the build from the lockfile. Compare SHA-256 hashes. Review the plugin, both guides and every screenshot for private content.
- [ ] Review all changes. Require Windows, Linux, both Mac checks and the shared digest comparison. Squash merge to protected `main`.

## Wiki

- [ ] Use a clean, separate clone of [the Wiki](https://github.com/ncepuee/TableView/wiki) at `.smoke/wiki-public`. Check for independent edits and pull with `--ff-only`. Review and reconcile changes in `wiki/` before syncing.
- [ ] Run `node scripts/wiki.mjs --sync .smoke/wiki-public`, review the Wiki diff, stage only expected pages and push an ordinary commit. Clone again and verify with `node scripts/wiki.mjs --compare <wiki-clone>`.

## Publish

- [ ] Verify the merged commit and green main CI. Confirm the numeric tag is unused. Obsidian requires an annotated `X.Y.Z` tag that matches the manifest exactly. The release title may include a leading v.
- [ ] Push only that tag. Wait for tag CI and provenance. Download the three attested plugin files from the matching build. Verify against the locked local build and [release notes](docs/releases/).
- [ ] Create a draft with the three files, verify its target, then publish the stable GitHub release. Leave the manual ZIP in Actions. Keep published releases immutable.
- [ ] Download all three assets again. Compare SHA-256 with the release and verify GitHub attestations against the tag and commit. Test installation in a clean vault. Check remote badges, version links, Wiki, files and the [directory instructions](https://docs.obsidian.md/plugins/releasing/submit-plugin).
- [ ] Submit with the maintainer account and review scan results. Track GitHub publication and directory acceptance separately.
