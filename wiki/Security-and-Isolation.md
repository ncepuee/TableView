# Privacy and recovery

[English](Security-and-Isolation.md) · [简体中文](Security-and-Isolation-ZH.md) · [Home](Home.md) · [Table View](https://github.com/ncepuee/TableView) · [Releases](https://github.com/ncepuee/TableView/releases/latest)

## What stays local

The plugin reads the current note for table actions and uses Obsidian's plugin data store for preferences. It has no account system, analytics or network service. Compact lookup keys derived from the path and table identity support per-note preferences. Treat this file as private configuration. A vault sync tool may sync it separately.

## What changes text

- Applying a style, sorting or filtering leaves the original Markdown unchanged.
- Adding, editing or confirming removal of a caption and inserting a table write to the note. Removal also deletes the blank separator. Saving an old caption can clear an obsolete alignment comment.
- Copy actions select text for you to copy. The plugin does not monitor the clipboard.

Use editor Undo for an editor change. In Reading view, edit the caption again or use file history. Disable the plugin to restore theme styling. For security issues use [private reporting](https://github.com/ncepuee/TableView/security/advisories/new) with synthetic data only.

---

[All pages](_Sidebar.md) · [Report an issue](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
