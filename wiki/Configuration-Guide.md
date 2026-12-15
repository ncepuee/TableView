# Installation and settings

[English](Configuration-Guide.md) · [简体中文](Configuration-Guide-ZH.md) · [Home](Home.md) · [Table View](https://github.com/ncepuee/TableView) · [Releases](https://github.com/ncepuee/TableView/releases/latest)

## Install

Download the three files from [the latest release](https://github.com/ncepuee/TableView/releases/latest). Place `main.js`, `manifest.json` and `styles.css` directly in `.obsidian/plugins/table-view/` in your vault. Use your custom configuration folder if different. Reload Obsidian Desktop 1.12.7 or later, then enable **Table View** under **Community plugins**. Keep `data.json` on upgrades.

## Settings → Table View

| Setting | Initial value | Change it when… |
| --- | --- | --- |
| Apply to | All notes | Use Marked notes only to opt in, or Paused to stop formatting. |
| Rule style | Double-rule table | Choose Single-rule table for single outer rules. |
| Table position | Center | Choose left or right for narrow tables. |
| Data cell alignment | Use Markdown alignment | Center text and numbers together or align an entire body to one side. |
| Typography | Academic · Reading | Choose 8 pt for compact proofs or Use theme font. |
| Fill text width | Off | Stretch tables across the text column. |
| Center captions and Show caption pencil | On | Disable either control independently. |
| Language | Follow app language | Pick English or 简体中文. |

In note properties add `table-view` to `cssclasses` to opt in, or `table-view-off` to exclude a note. Preserve any existing classes.

---

[All pages](_Sidebar.md) · [Report an issue](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
