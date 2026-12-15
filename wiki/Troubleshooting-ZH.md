# 故障排查

[English](Troubleshooting.md) · [简体中文](Troubleshooting-ZH.md) · [首页](Home-ZH.md) · [Table View](https://github.com/ncepuee/TableView) · [下载](https://github.com/ncepuee/TableView/releases/latest)

| 现象 | 排查方法 |
| --- | --- |
| 没有三线表样式 | 切换到阅读视图或实时预览。检查应用范围、排除类和[样式优先级](Core-Concepts-ZH.md)。可关闭片段并用默认主题复测。 |
| 数值仍靠右 | 改**表内文字与数值**。只移动整表会保留原列对齐，同时检查是否指定了单表对齐。 |
| 找不到铅笔 | 打开题注编辑按钮，确认表格使用三线表且题注可识别。新增题注可走**选择表格显示方式 → 添加题注**。 |
| 单表修改没有生效 | 先关闭统一全篇，再检查本表显示和线型。 |
| 旧对齐注释出现在正文 | 核对题注后用铅笔保存一次。插件不会自动改写整个笔记库。 |
| 提示无法保存 | 检查同文档中的表号是否唯一。若正文刚刚变化，请关闭弹窗并重新打开。 |
| 查看器找不到表格 | 检查各行列数及竖线转义。超过 100 列或 2 万单元格解析预算的表格会跳过。 |

如仍能复现，请在[问题反馈](https://github.com/ncepuee/TableView/issues/new/choose)提供插件版本、Obsidian 版本、操作系统和最小虚构示例。

---

[所有页面](_Sidebar.md) · [提交问题](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
