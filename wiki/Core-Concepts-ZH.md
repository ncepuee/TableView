# 样式优先级

[English](Core-Concepts.md) · [简体中文](Core-Concepts-ZH.md) · [首页](Home-ZH.md) · [Table View](https://github.com/ncepuee/TableView) · [下载](https://github.com/ncepuee/TableView/releases/latest)

## 哪项设置生效

| 情况 | 显示结果 |
| --- | --- |
| 暂停排版或本篇已排除 | 使用主题原生外观。 |
| 打开统一全篇 | 本篇默认设置暂时优先。 |
| 单张表已指定显示方式 | 该表沿用自己的选择。 |
| 本表跟随本篇 | 优先采用本篇默认值，再跟随全局。 |

**自动**清除本表指定的线型。**跟随本篇**清除本表的显示方式覆盖。**跟随全局**撤销本篇显示方式覆盖。选择单线或双线按钮会启用三线表。

## 如何识别同一张表

显示方式使用库内相对路径、规范化表头及同表头表格的出现顺序。单表对齐使用路径和表号。建议在同一笔记内使用唯一表号，用铅笔改号可一起迁移对齐设置。移动笔记或调换同表头表格顺序后，请核对设置。

---

[所有页面](_Sidebar.md) · [提交问题](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
