#!/usr/bin/env bash
set -euo pipefail
[[ "$(uname -s)" == Linux && "${GITHUB_ACTIONS:-}" == true ]]
stage=$(mktemp -d "$RUNNER_TEMP/tableview-app.XXXXXX")
cd "$stage"
curl -fsSL --retry 3 --max-time 240 \
  https://github.com/obsidianmd/obsidian-releases/releases/download/v1.15.1/obsidian_1.15.1_amd64.deb \
  --output obsidian.deb
echo 'f77b6dfc8c040214f2febad2b1b9b051b6a838a47b0f4fb90a31cfcb79b8fcec  obsidian.deb' | sha256sum --check
sudo apt-get install -y --no-install-recommends ./obsidian.deb xvfb xauth
cd "$GITHUB_WORKSPACE"
xvfb-run -a node tests/desktop/run.mjs "$(command -v obsidian)"
