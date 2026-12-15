# Development and verification

[English](Development.md) · [简体中文](Development-ZH.md) · [Home](Home.md) · [Table View](https://github.com/ncepuee/TableView) · [Releases](https://github.com/ncepuee/TableView/releases/latest)

Use Node.js 24. Run the steps in [CONTRIBUTING](https://github.com/ncepuee/TableView/blob/main/CONTRIBUTING.md) from a clean checkout. The lockfile fixes development dependencies. The build uses TypeScript and esbuild.

- Keep caption parsing and grid transformations testable without a running app.
- Check UI changes in a separate vault using the [desktop harness](https://github.com/ncepuee/TableView/blob/main/docs/VERIFICATION.md).
- Edit the Markdown files in [wiki/](https://github.com/ncepuee/TableView/tree/main/wiki) and submit a pull request. The mirrored GitHub Wiki uses page names without file extensions.
- Use the [release checklist](https://github.com/ncepuee/TableView/blob/main/RELEASE-CHECKLIST.md) for packaging, numeric tags, SHA-256 and build provenance.

---

[All pages](_Sidebar.md) · [Report an issue](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
