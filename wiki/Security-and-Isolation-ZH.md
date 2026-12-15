# 隐私与恢复

[English](Security-and-Isolation.md) · [简体中文](Security-and-Isolation-ZH.md) · [首页](Home-ZH.md) · [Table View](https://github.com/ncepuee/TableView) · [下载](https://github.com/ncepuee/TableView/releases/latest)

## 本地数据

表格操作读取当前笔记，偏好设置由 Obsidian 的插件数据存储管理。插件无需账号，不依赖网络服务，也没有遥测。单表偏好使用由路径和表格特征生成的短标识。请将插件数据视为私有配置，笔记库同步工具可能单独同步该文件。

## 哪些操作会改变原文

- 切换样式、排序和筛选保留原文。
- 添加、编辑或确认移除题注，以及插入表格会写入笔记。移除题注也会删除其分隔空行。保存旧版题注时可能清理已停用的对齐注释。
- 复制功能先选中文字，再由你按快捷键复制。插件不监控剪贴板。

编辑模式中可撤销。阅读视图中可再次修改题注或通过文件历史恢复。停用插件可恢复主题外观。安全问题请通过[私密报告](https://github.com/ncepuee/TableView/security/advisories/new)提交，仅使用虚构示例。

---

[所有页面](_Sidebar.md) · [提交问题](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
