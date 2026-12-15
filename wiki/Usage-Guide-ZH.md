# 表格操作指南

[English](Usage-Guide.md) · [简体中文](Usage-Guide-ZH.md) · [首页](Home-ZH.md) · [Table View](https://github.com/ncepuee/TableView) · [下载](https://github.com/ncepuee/TableView/releases/latest)

## 给一张表换样式

1. 鼠标移到表格上，点右上角表格图标。也可以直接运行**选择表格显示方式**命令。
2. 按序号或表头选择目标表。选择**通用三线表 · 单线**、**IEEE TIE · 双线**或 **Obsidian 原生**。
3. 点保存。要设置整篇默认样式，打开笔记 **⋯ → 本篇表格样式**。需要整篇一致时打开**统一全篇**。

## 添加、修改和移除题注

无题注时点加号，有题注时点铅笔。也可以在显示方式弹窗中选择**添加题注**、**编辑题注**或**移除题注**。确认移除前核对要删除的原文。确认题注操作时也会保存待提交的显示选项。点保存或按 Enter 后停留在表格附近。

以下示例中，题注和表头之间空一行。

```markdown
**表 1　周六面包店菜单**

| 品名 | 库存 |
| :--- | ---: |
| 黑麦面包 | 12 |
| 柠檬挞 | 24 |
```

分行题注也可把 `**表 II**` 和 `**周末订单统计**` 写在相邻的两行。**表内文字与数值 → 居中**负责单元格，**整表位置 → 居中**负责整张表。各项均可单独恢复跟随全局。

## 筛选与粘贴

点击表头排序，筛选后选择复制按钮，再按 Ctrl+C 或 Cmd+C 复制选中的内容。新建表格时，把带表头的矩形数据粘贴到插入弹窗，检查预览并在光标处插入。

---

[所有页面](_Sidebar.md) · [提交问题](https://github.com/ncepuee/TableView/issues/new/choose) · [MIT](https://github.com/ncepuee/TableView/blob/main/LICENSE)
