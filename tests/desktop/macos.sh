#!/usr/bin/env bash
set -euo pipefail
[[ "$(uname -s)" == Darwin && "${GITHUB_ACTIONS:-}" == true ]]
sw_vers
uname -m
stage=$(mktemp -d "$RUNNER_TEMP/tableview-app.XXXXXX")
cd "$stage"
curl -fsSL --retry 3 --max-time 240 \
  https://github.com/obsidianmd/obsidian-releases/releases/download/v1.15.1/Obsidian-1.15.1.dmg \
  --output Obsidian.dmg
echo 'e05c7e3e2262b14c965bb246dcb74a30fc9098bd669e42957c4d9f788d04fdf4  Obsidian.dmg' | shasum -a 256 -c -
hdiutil attach -quiet -readonly -nobrowse -mountpoint "$stage/mount" Obsidian.dmg
trap 'hdiutil detach -quiet "$stage/mount"' EXIT
ditto "$stage/mount/Obsidian.app" "$stage/Obsidian.app"
cd "$GITHUB_WORKSPACE"
node tests/desktop/run.mjs "$stage/Obsidian.app/Contents/MacOS/Obsidian"
