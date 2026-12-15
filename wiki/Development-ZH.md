# 开发与验证

[English](Development.md) · [简体中文](Development-ZH.md) · [首页](Home-ZH.md) · [Table View](https://github.com/ncepuee/TableView) · [下载](https://github.com/ncepuee/TableView/releases/latest)

使用 Node.js 24，在干净检出的项目中依照[贡献指南](https://github.com/ncepuee/TableView/blob/main/CONTRIBUTING.md)验证。锁文件固定开发依赖，构建使用 TypeScript 与 esbuild。

- 保持题注解析和表格数据转换可独立测试。
- 界面修改通过[隔离库桌面测试](https://github.com/ncepuee/TableView/blob/main/docs/VERIFICATION.md)验证。
- 在项目内的 [wiki/](https://github.com/ncepuee/TableView/tree/main/wiki) 修改中英文文档，随 PR 一起评审。独立 GitHub Wiki 中的链接使用无扩展名页面名称。
- 依照[发布清单](https://github.com/ncepuee/TableView/blob/main/RELEASE-CHECKLIST.md)核对打包、数字标签、SHA-256 和构建来源。

---

[所有页面](_Sidebar.md) · [提交问题](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
