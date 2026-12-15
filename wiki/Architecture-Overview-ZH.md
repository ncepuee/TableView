# 架构总览

[English](Architecture-Overview.md) · [简体中文](Architecture-Overview-ZH.md) · [首页](Home-ZH.md) · [Table View](https://github.com/ncepuee/TableView) · [下载](https://github.com/ncepuee/TableView/releases/latest)

## 表格如何显示

1. Obsidian 渲染原生 Markdown。阅读视图提供渲染后的片段，实时预览使用编辑器的表格组件。
2. 题注解析器识别表格边界和相邻的表号，跳过属性、代码块、注释和块级公式。
3. 显示层按笔记和表格标识关联样式。滚动到原来不可见的表格时重新应用设置。
4. CSS 负责字体、宽度、线型和对齐。普通单元格的编辑仍由 Obsidian 处理。

## 保存修改

显示选项先进入草稿，保存后写入插件设置。修改题注时会检查正文是否与打开弹窗时一致。实时预览一起更新编辑器内容和光标，阅读视图通过 Obsidian 文件处理接口更新当前文件。查看器在独立表格副本中排序和筛选。

详见[源码模块](https://github.com/ncepuee/TableView/tree/main/src)及[样式优先级](Core-Concepts-ZH.md)。

---

[所有页面](_Sidebar.md) · [提交问题](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
