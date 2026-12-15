# Troubleshooting

[English](Troubleshooting.md) · [简体中文](Troubleshooting-ZH.md) · [Home](Home.md) · [Table View](https://github.com/ncepuee/TableView) · [Releases](https://github.com/ncepuee/TableView/releases/latest)

| Symptom | Check |
| --- | --- |
| No rules appear | Use Reading view or Live Preview. Check the scope, exclusion class and [style precedence](Core-Concepts.md). Try the default theme with snippets disabled. |
| Numbers remain right aligned | Change **Data cell alignment**. Moving the table alone preserves Markdown column alignment. Check whether this table has a local override. |
| No pencil appears | Turn on the pencil and use an academic table with a recognized label. For a new title open **Choose table display → Add caption**. |
| One table ignores a new rule | Turn off the uniform note override. Check **This table**, then the rule selector. |
| An old alignment comment is visible | Review the caption in the editor and save it once from the pencil. There is no automatic vault-wide rewrite. |
| A save is rejected | Reopen the dialog after a concurrent edit. Check that the table number is unique. |
| A table is missing from the inspector | Check row shape and escaped pipes. Large tables above 100 columns or the 20,000-cell parsing budget are skipped. |

For a reproducible report, include the plugin version, Obsidian version, platform and a small fictional example in [Issues](https://github.com/ncepuee/TableView/issues/new/choose).

---

[All pages](_Sidebar.md) · [Report an issue](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
