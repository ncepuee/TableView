# Architecture overview

[English](Architecture-Overview.md) · [简体中文](Architecture-Overview-ZH.md) · [Home](Home.md) · [Table View](https://github.com/ncepuee/TableView) · [Releases](https://github.com/ncepuee/TableView/releases/latest)

## From Markdown to a styled table

1. Obsidian renders native Markdown. Reading view exposes rendered sections. Live Preview uses the editor's table widgets.
2. The caption parser finds table boundaries and adjacent labels. It skips frontmatter, code blocks, comments and block math.
3. The display layer associates a rendered table with a note and a table key. It refreshes the style when a previously hidden section becomes visible.
4. CSS applies typography, width, rule thickness and alignment. The host still handles ordinary cell edits.

## Changes to a note

Display choices pass through a draft before saving to plugin settings. An explicit caption edit checks that the source still matches the text used to populate the dialog. Live Preview updates the editor and cursor together. Reading view uses Obsidian's file processing API. The inspector sorts and filters a separate grid.

See the [source modules](https://github.com/ncepuee/TableView/tree/main/src) and [style precedence](Core-Concepts.md).

---

[All pages](_Sidebar.md) · [Report an issue](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
