<h1 align="center"><img src="assets/tableview-logo.svg" alt="" width="96" height="96"><br>Table View</h1>

<p align="center"><strong>English</strong> · <a href="README_CN.md">简体中文</a></p>

<p align="center">Turn Markdown tables into academic three-line tables in Obsidian. Edit captions and align text and numbers right in your note.</p>

<p align="center">
  <a href="https://openai.com/codex/"><img alt="Codex Code Support" src="https://img.shields.io/badge/Codex-Code_Support-orange?logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTguMDg2LjQ1N2E2LjEwNSA2LjEwNSAwIDAxMy4wNDYtLjQxNWMxLjMzMy4xNTMgMi41MjEuNzIgMy41NjQgMS43YS4xMTcuMTE3IDAgMDAuMTA3LjAyOWMxLjQwOC0uMzQ2IDIuNzYyLS4yMjQgNC4wNjEuMzY2bC4wNjMuMDMuMTU0LjA3NmMxLjM1Ny43MDMgMi4zMyAxLjc3IDIuOTE4IDMuMTk4LjI3OC42NzkuNDE4IDEuMzg4LjQyMSAyLjEyNmE1LjY1NSA1LjY1NSAwIDAxLS4xOCAxLjYzMS4xNjcuMTY3IDAgMDAuMDQuMTU1IDUuOTgyIDUuOTgyIDAgMDExLjU3OCAyLjg5MWMuMzg1IDEuOTAxLS4wMSAzLjYxNS0xLjE4MyA1LjE0bC0uMTgyLjIyYTYuMDYzIDYuMDYzIDAgMDEtMi45MzQgMS44NTEuMTYyLjE2MiAwIDAwLS4xMDguMTAyYy0uMjU1LjczNi0uNTExIDEuMzY0LS45ODcgMS45OTItMS4xOTkgMS41ODItMi45NjIgMi40NjItNC45NDggMi40NTEtMS41ODMtLjAwOC0yLjk4Ni0uNTg3LTQuMjEtMS43MzZhLjE0NS4xNDUgMCAwMC0uMTQtLjAzMmMtLjUxOC4xNjctMS4wNC4xOTEtMS42MDQuMTg1YTUuOTI0IDUuOTI0IDAgMDEtMi41OTUtLjYyMiA2LjA1OCA2LjA1OCAwIDAxLTIuMTQ2LTEuNzgxYy0uMjAzLS4yNjktLjQwNC0uNTIyLS41NTEtLjgyMWE3Ljc0IDcuNzQgMCAwMS0uNDk1LTEuMjgzIDYuMTEgNi4xMSAwIDAxLS4wMTctMy4wNjQuMTY2LjE2NiAwIDAwLjAwOC0uMDc0LjExNS4xMTUgMCAwMC0uMDM3LS4wNjQgNS45NTggNS45NTggMCAwMS0xLjM4LTIuMjAyIDUuMTk2IDUuMTk2IDAgMDEtLjMzMy0xLjU4OSA2LjkxNSA2LjkxNSAwIDAxLjE4OC0yLjEzMmMuNDUtMS40ODQgMS4zMDktMi42NDggMi41NzctMy40OTMuMjgyLS4xODguNTUtLjMzNC44MDItLjQzOC4yODYtLjEyLjU3My0uMjIuODYxLS4zMDRhLjEyOS4xMjkgMCAwMC4wODctLjA4N0E2LjAxNiA2LjAxNiAwIDAxNS42MzUgMi4zMUM2LjMxNSAxLjQ2NCA3LjEzMi44NDYgOC4wODYuNDU3em0tLjgwNCA3Ljg1YS44NDguODQ4IDAgMDAtMS40NzMuODQybDEuNjk0IDIuOTY1LTEuNjg4IDIuODQ4YS44NDkuODQ5IDAgMDAxLjQ2Ljg2NGwxLjk0LTMuMjcyYS44NDkuODQ5IDAgMDAuMDA3LS44NTRsLTEuOTQtMy4zOTN6bTUuNDQ2IDYuMjRhLjg0OS44NDkgMCAwMDAgMS42OTVoNC44NDhhLjg0OS44NDkgMCAwMDAtMS42OTZoLTQuODQ4eiIvPjwvc3ZnPg==&amp;logoColor=white"></a>
  <a href="https://openai.com/"><img alt="GPT-6 · Agent used@1.5.1" src="https://img.shields.io/badge/GPT--6-Agent_used%401.5.1-412991?logo=data:image/svg%2bxml;base64,PHN2ZyByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+T3BlbkFJPC90aXRsZT48cGF0aCBmaWxsPSIjZmZmIiBkPSJNMjIuMjgxOSA5LjgyMTFhNS45ODQ3IDUuOTg0NyAwIDAgMC0uNTE1Ny00LjkxMDggNi4wNDYyIDYuMDQ2MiAwIDAgMC02LjUwOTgtMi45QTYuMDY1MSA2LjA1NTEgMCAwIDAgNC45ODA3IDQuMTgxOGE1Ljk4NDcgNS45ODQ3IDAgMCAwLTMuOTk3NyAyLjkgNi4wNDYyIDYuMDQ2MiAwIDAgMCAuNzQyNyA3LjA5NjYgNS45OCA1Ljk4IDAgMCAwIC41MTEgNC45MTA3IDYuMDUxIDYuMDUxIDAgMCAwIDYuNTE0NiAyLjkwMDFBNS45ODQ3IDUuOTg0NyAwIDAgMCAxMy4yNTk5IDI0YTYuMDU1NyA2LjA1NTcgMCAwIDAgNS43NzE4LTQuMjA1OCA1Ljk4OTQgNS45ODk0IDAgMCAwIDMuOTk3Ny0yLjkwMDEgNi4wNTU3IDYuMDU1NyAwIDAgMC0uNzQ3NS03LjA3Mjl6bS05LjAyMiAxMi42MDgxYTQuNDc1NSA0LjQ3NTUgMCAwIDEtMi44NzY0LTEuMDQwOGwuMTQxOS0uMDgwNCA0Ljc3ODMtMi43NTgyYS43OTQ4Ljc5NDggMCAwIDAgLjM5MjctLjY4MTN2LTYuNzM2OWwyLjAyIDEuMTY4NmEuMDcxLjA3MSAwIDAgMSAuMDM4LjA1MnY1LjU4MjZhNC41MDQgNC41MDQgMCAwIDEtNC40OTQ1IDQuNDk0NHptLTkuNjYwNy00LjEyNTRhNC40NzA4IDQuNDcwOCAwIDAgMS0uNTM0Ni0zLjAxMzdsLjE0Mi4wODUyIDQuNzgzIDIuNzU4MmEuNzcxMi43NzEyIDAgMCAwIC43ODA2IDBsNS44NDI4LTMuMzY4NXYyLjMzMjRhLjA4MDQuMDgwNCAwIDAgMS0uMDMzMi4wNjE1TDkuNzQgMTkuOTUwMmE0LjQ5OTIgNC40OTkyIDAgMCAxLTYuMTQwOC0xLjY0NjR6TTIuMzQwOCA3Ljg5NTZhNC40ODUgNC40ODUgMCAwIDEgMi4zNjU1LTEuOTcyOFYxMS42YS43NjY0Ljc2NjQgMCAwIDAgLjM4NzkuNjc2NWw1LjgxNDQgMy4zNTQzLTIuMDIwMSAxLjE2ODVhLjA3NTcuMDc1NyAwIDAgMS0uMDcxIDBsLTQuODMwMy0yLjc4NjVBNC41MDQgNC41MDQgMCAwIDEgMi4zNDA4IDcuODcyem0xNi41OTYzIDMuODU1OEwxMy4xMDM4IDguMzY0IDE1LjExOTIgNy4yYS4wNzU3LjA3NTcgMCAwIDEgLjA3MSAwbDQuODMwMyAyLjc5MTNhNC40OTQ0IDQuNDk0NCAwIDAgMS0uNjc2NSA4LjEwNDJ2LTUuNjc3MmEuNzkuNzkgMCAwIDAtLjQwNy0uNjY3em0yLjAxMDctMy4wMjMxbC0uMTQyLS4wODUyLTQuNzczNS0yLjc4MThhLjc3NTkuNzc1OSAwIDAgMC0uNzg1NCAwTDkuNDA5IDkuMjI5N1Y2Ljg5NzRhLjA2NjIuMDY2MiAwIDAgMSAuMDI4NC0uMDYxNWw0LjgzMDMtMi43ODY2YTQuNDk5MiA0LjQ5OTIgMCAwIDEgNi42ODAyIDQuNjZ6TTguMzA2NSAxMi44NjNsLTIuMDItMS4xNjM4YS4wODA0LjA4MDQgMCAwIDEtLjAzOC0uMDU2N1Y2LjA3NDJhNC40OTkyIDQuNDk5MiAwIDAgMSA3LjM3NTctMy40NTM3bC0uMTQyLjA4MDVMOC43MDQgNS40NTlhLjc5NDguNzk0OCAwIDAgMC0uMzkyNy42ODEzem0xLjA5NzYtMi4zNjU0bDIuNjAyLTEuNDk5OCAyLjYwNjkgMS40OTk4djIuOTk5NGwtMi41OTc0IDEuNDk5Ny0yLjYwNjctMS40OTk3WiIvPjwvc3ZnPg==&amp;logoColor=white"></a>
  <a href="https://www.hust.edu.cn/"><img alt="HUST Created Location" src="https://img.shields.io/endpoint?url=https%3A%2F%2Fgist.githubusercontent.com%2Fncepuee%2Fe394cf76b255550ed1db93e6a0f69ae1%2Fraw%2FHUSTBadge.json"></a>
</p>

<p align="center">
  <a href="https://github.com/ncepuee/TableView/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/ncepuee/TableView/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/ncepuee/TableView/releases/tag/1.5.1"><img alt="Release v1.5.1" src="https://img.shields.io/badge/Release-v1.5.1-117a65"></a>
  <a href="LICENSE"><img alt="License MIT" src="https://img.shields.io/badge/License-MIT-176bb5"></a>
  <a href="https://obsidian.md/download"><img alt="Obsidian Desktop 1.12.7+" src="https://img.shields.io/badge/Obsidian_Desktop-1.12.7%2B-7748e6?logo=obsidian&amp;logoColor=white"></a>
  <img alt="Windows macOS Linux" src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-0078D4">
  <a href="https://github.com/ncepuee/TableView/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/ncepuee/TableView?logo=github&amp;cacheSeconds=86400"></a>
</p>

<p align="center"><a href="https://github.com/ncepuee/TableView/releases/tag/1.5.1">Downloads</a> · <a href="#installation">Install</a> · <a href="#usage">Usage</a> · <a href="wiki/Home.md">Guide</a> · <a href="https://github.com/ncepuee/TableView/wiki">Wiki</a> · <a href="CHANGELOG.md">Changelog</a> · <a href="https://github.com/ncepuee/TableView/issues">Issues</a></p>

## Overview

Open a note with a Markdown table in Reading view or Live Preview. Give the whole note one rule style, or format just one table and keep the rest in your Obsidian theme.

<p align="center"><img src="docs/screenshots/preview.png" width="660" alt="Reading view with two fictional tables showing a bakery menu and weekend orders"></p>

Try the [English](examples/Preview-EN.md) or [Chinese](examples/Preview-ZH.md) sample. Both use the same fictional bakery menu and weekend orders.

## Features

| Feature | What it does |
| --- | --- |
| Academic rules | Choose classic single rules or IEEE TIE double outer rules. Only the top, header separator and bottom remain visible. |
| Table and note styles | Set a vault default, apply one style to a whole note or mix native, single-rule and double-rule tables on one page. |
| Bilingual captions | Use Chinese or English labels, Roman numerals, section numbers, two-line titles and inline math. Captions stay close to the table. Edit controls disappear in print. |
| Independent alignment | Center the header, preserve Markdown column alignment or align all body cells left, center or right. Position the whole table separately. |
| Width and type | Fit the contents, fill the text width or scroll wide tables horizontally. Choose a reading font, compact 8 pt type or the theme font. |
| Table inspector | Keep the header visible, freeze the first column, search across columns, sort numbers and check count, mean and range. Copy just the matching rows. |
| Templates and Excel | Start from a parameter grid, a comparison table or a blank table. Paste a range of spreadsheet cells and preview it before insertion. |
| Language and views | Follow Obsidian or select English or Simplified Chinese. Work in Reading view and Live Preview. Source mode shows the original Markdown. |

## Installation

Table View runs on Obsidian Desktop **1.12.7 or later** for Windows, macOS and Linux. Its plugin ID is `table-view`.

1. Download **main.js**, **manifest.json** and **styles.css** from [Table View v1.5.1](https://github.com/ncepuee/TableView/releases/tag/1.5.1).
2. In the vault's configuration folder, create `plugins/table-view/` and put all three files directly inside it. The default path is `.obsidian/plugins/table-view/`.
3. Reload Obsidian and enable **Table View** under **Settings → Community plugins**. For an update, disable the plugin, replace only those three files and enable it again. Keep `data.json` to retain your choices.

## Usage

| What you want | Where to set it |
| --- | --- |
| Format a single table | Hover at the top right. In **Choose table display**, select **IEEE TIE · Double** or **Classic · Single** and save. Both styles keep a thin rule below the header. |
| Keep a native table | Select **This table → Obsidian default**. Choose **Follow note** to undo the override. |
| Use one style throughout | Open the note's **⋯ → Table style for this note**. Pick a default and turn on **Apply to every table**. Switching it off restores individual choices. |
| Add or remove a caption | Open **Choose table display → Caption**. Preview the text before confirming removal. The plus button also adds a missing caption. |
| Center the values | Click the pencil, then **Data cell alignment → Center**. **Table position** moves the entire table. The two settings are independent. |
| Inspect many rows | Run **Inspect and filter tables**. Sort, search, freeze the first column and copy the result as Markdown or tab-separated data. The source order stays intact. |
| Create a table | In the editor, run **Insert academic table or paste Excel data**. Choose a template or paste a rectangular range, check the preview and insert it. |

<p align="center"><img src="docs/screenshots/table-style.png" width="47%" alt="Select single or double rules and add a caption"> <img src="docs/screenshots/caption.png" width="47%" alt="Edit a caption and align cells separately from the table"></p>

### Defaults and captions

New installations use double outer rules in all notes. Tables and headers are centered. Body cells follow Markdown alignment. Change the defaults or select English or 简体中文 under **Settings → Table View**. Set `cssclasses: [table-view-off]` in a note to exclude it. For opt-in use, select **Marked notes only** and add `table-view` to the desired notes' `cssclasses`.

A caption is ordinary text directly above the table. For an English two-line caption, end the first line with two spaces. In Chinese, a single line such as `**表 1　周六面包店菜单**` also works. Save with the pencil to stay near the table. See [caption examples and reset instructions](wiki/Usage-Guide.md).

### Try it in a new note

Paste the following into a blank note, then switch to Reading view. Click the pencil to edit the title or center the prices.

```markdown
**TABLE I**  
Saturday Bakery Menu

| Item | Portion | Price (USD) |
| :--- | :---: | ---: |
| Rye loaf | 1 loaf | 6.30 |
| Lemon tart | 1 slice | 2.40 |
| Oat cookie | 1 piece | 1.80 |
```

### Sort and copy without changing the note

Open **Inspect and filter tables** from the ribbon or command palette. Click **Price (USD)** to sort ascending, click again for descending, then once more for the original order. Filter for `Lemon`, select **Copy for Excel** or **Copy Markdown**, and press **Ctrl+C** or **Cmd+C** on the selected text.

![The inspector sorts the sample menu by price and shows the numeric summary](docs/screenshots/inspector.png)

### Limits and shortcuts

- Search **Table View** in the command palette for all six commands, including **Switch between double and single rules** and **Edit table caption and alignment**. See the [command reference](wiki/Command-Reference.md).
- Spreadsheet import accepts a rectangular tab-separated range with a header, 2–40 columns, up to 500 data rows and at most 200,000 characters. It does not open workbooks or run formulas.
- Switch to **Obsidian default** to use your theme's fonts, borders and alignment. Choose the academic display again to restore saved academic settings.

## Privacy and recovery

The plugin works offline. It requires no account, network service, telemetry or automatic clipboard access. Formatting preferences live in the plugin's `data.json`. Changing presentation leaves the text untouched. Confirming an insertion, caption edit or removal changes Markdown. Saving a legacy caption also removes its old alignment comment. There is no bulk migration.

Undo editor changes in Obsidian. For a saved Reading view edit, use the pencil again or restore a file version. Disabling the plugin restores theme styling and leaves saved text in place. Renaming a file, changing a header or editing a table number by hand can require [reapplying an override](wiki/Troubleshooting.md).

## Development

Use Node.js 24 and the committed lockfile.

```sh
npm ci
npm audit
npm run lint
npm test
npm run package
npm run verify
```

The package command creates an install folder, ZIP and SHA-256 list in `dist/`. Read the [architecture](wiki/Architecture-Overview.md), [desktop checks](docs/VERIFICATION.md), [contribution guide](CONTRIBUTING.md) and [security policy](SECURITY.md).

## License and credits

Public source under the [MIT license](LICENSE). Retain the copyright notice and license when redistributing. [Rich Table](https://github.com/SdKay/obsidian-rich-table) inspired the table inspector. Table View has its own implementation and styles. Desktop test scripts adapt [Figure View](https://github.com/ncepuee/FigureView) under MIT. The IEEE TIE preset is a visual approximation. Check your publication's template for final typesetting.
