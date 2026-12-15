# 安装与设置

[English](Configuration-Guide.md) · [简体中文](Configuration-Guide-ZH.md) · [首页](Home-ZH.md) · [Table View](https://github.com/ncepuee/TableView) · [下载](https://github.com/ncepuee/TableView/releases/latest)

## 安装

从[最新版本](https://github.com/ncepuee/TableView/releases/latest)下载 `main.js`、`manifest.json`、`styles.css`，直接放入笔记库的 `.obsidian/plugins/table-view/`。如果自定义过配置目录，请使用实际目录。重新加载 Obsidian 桌面版 1.12.7 或更高版本，在**第三方插件**中启用 **Table View**。升级时请保留 `data.json`。

## 设置 → Table View

| 设置 | 初始值 | 何时调整 |
| --- | --- | --- |
| 应用范围 | 全部笔记 | 可改为仅指定笔记或暂停排版。 |
| 线条样式 | IEEE TIE · 双线 | 顶线和底线需要单线时选通用三线表。 |
| 整表位置 | 居中 | 窄表需要靠左或靠右时调整。 |
| 表内文字与数值 | 保留原列对齐 | 需要统一居中、左对齐或右对齐时调整。 |
| 表格字体 | 论文 · 舒适阅读 | 可切换为 8 磅稿样或跟随主题。 |
| 铺满正文宽度 | 关闭 | 需要表格与正文等宽时打开。 |
| 居中显示题注与显示题注编辑按钮 | 开启 | 两项可独立关闭。 |
| 界面语言 | 跟随 Obsidian | 可指定简体中文或 English。 |

在笔记属性的 `cssclasses` 中加入 `table-view` 可指定启用，加入 `table-view-off` 可排除本篇。请保留已有的其他样式类。

---

[所有页面](_Sidebar.md) · [提交问题](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
