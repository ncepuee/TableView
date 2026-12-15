<h1 align="center"><img src="assets/tableview-logo.svg" alt="" width="96" height="96"><br>Table View</h1>

<p align="center"><a href="README.md">English</a> · <strong>简体中文</strong></p>

<p align="center">把 Obsidian 的 Markdown 表格排成论文三线表，直接编辑题注，分别设置整表位置和表内文字、数值的对齐方式。</p>

<p align="center">
  <a href="https://openai.com/codex/"><img alt="Codex Code Support" src="https://img.shields.io/badge/Codex-Code_Support-orange?logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTguMDg2LjQ1N2E2LjEwNSA2LjEwNSAwIDAxMy4wNDYtLjQxNWMxLjMzMy4xNTMgMi41MjEuNzIgMy41NjQgMS43YS4xMTcuMTE3IDAgMDAuMTA3LjAyOWMxLjQwOC0uMzQ2IDIuNzYyLS4yMjQgNC4wNjEuMzY2bC4wNjMuMDMuMTU0LjA3NmMxLjM1Ny43MDMgMi4zMyAxLjc3IDIuOTE4IDMuMTk4LjI3OC42NzkuNDE4IDEuMzg4LjQyMSAyLjEyNmE1LjY1NSA1LjY1NSAwIDAxLS4xOCAxLjYzMS4xNjcuMTY3IDAgMDAuMDQuMTU1IDUuOTgyIDUuOTgyIDAgMDExLjU3OCAyLjg5MWMuMzg1IDEuOTAxLS4wMSAzLjYxNS0xLjE4MyA1LjE0bC0uMTgyLjIyYTYuMDYzIDYuMDYzIDAgMDEtMi45MzQgMS44NTEuMTYyLjE2MiAwIDAwLS4xMDguMTAyYy0uMjU1LjczNi0uNTExIDEuMzY0LS45ODcgMS45OTItMS4xOTkgMS41ODItMi45NjIgMi40NjItNC45NDggMi40NTEtMS41ODMtLjAwOC0yLjk4Ni0uNTg3LTQuMjEtMS43MzZhLjE0NS4xNDUgMCAwMC0uMTQtLjAzMmMtLjUxOC4xNjctMS4wNC4xOTEtMS42MDQuMTg1YTUuOTI0IDUuOTI0IDAgMDEtMi41OTUtLjYyMiA2LjA1OCA2LjA1OCAwIDAxLTIuMTQ2LTEuNzgxYy0uMjAzLS4yNjktLjQwNC0uNTIyLS41NTEtLjgyMWE3Ljc0IDcuNzQgMCAwMS0uNDk1LTEuMjgzIDYuMTEgNi4xMSAwIDAxLS4wMTctMy4wNjQuMTY2LjE2NiAwIDAwLjAwOC0uMDc0LjExNS4xMTUgMCAwMC0uMDM3LS4wNjQgNS45NTggNS45NTggMCAwMS0xLjM4LTIuMjAyIDUuMTk2IDUuMTk2IDAgMDEtLjMzMy0xLjU4OSA2LjkxNSA2LjkxNSAwIDAxLjE4OC0yLjEzMmMuNDUtMS40ODQgMS4zMDktMi42NDggMi41NzctMy40OTMuMjgyLS4xODguNTUtLjMzNC44MDItLjQzOC4yODYtLjEyLjU3My0uMjIuODYxLS4zMDRhLjEyOS4xMjkgMCAwMC4wODctLjA4N0E2LjAxNiA2LjAxNiAwIDAxNS42MzUgMi4zMUM2LjMxNSAxLjQ2NCA3LjEzMi44NDYgOC4wODYuNDU3em0tLjgwNCA3Ljg1YS44NDguODQ4IDAgMDAtMS40NzMuODQybDEuNjk0IDIuOTY1LTEuNjg4IDIuODQ4YS44NDkuODQ5IDAgMDAxLjQ2Ljg2NGwxLjk0LTMuMjcyYS44NDkuODQ5IDAgMDAuMDA3LS44NTRsLTEuOTQtMy4zOTN6bTUuNDQ2IDYuMjRhLjg0OS44NDkgMCAwMDAgMS42OTVoNC44NDhhLjg0OS44NDkgMCAwMDAtMS42OTZoLTQuODQ4eiIvPjwvc3ZnPg==&amp;logoColor=white"></a>
  <a href="https://openai.com/"><img alt="GPT-6 · Agent used@1.5.1" src="https://img.shields.io/badge/GPT--6-Agent_used%401.5.1-412991?logo=data:image/svg%2bxml;base64,PHN2ZyByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+T3BlbkFJPC90aXRsZT48cGF0aCBmaWxsPSIjZmZmIiBkPSJNMjIuMjgxOSA5LjgyMTFhNS45ODQ3IDUuOTg0NyAwIDAgMC0uNTE1Ny00LjkxMDggNi4wNDYyIDYuMDQ2MiAwIDAgMC02LjUwOTgtMi45QTYuMDY1MSA2LjA1NTEgMCAwIDAgNC45ODA3IDQuMTgxOGE1Ljk4NDcgNS45ODQ3IDAgMCAwLTMuOTk3NyAyLjkgNi4wNDYyIDYuMDQ2MiAwIDAgMCAuNzQyNyA3LjA5NjYgNS45OCA1Ljk4IDAgMCAwIC41MTEgNC45MTA3IDYuMDUxIDYuMDUxIDAgMCAwIDYuNTE0NiAyLjkwMDFBNS45ODQ3IDUuOTg0NyAwIDAgMCAxMy4yNTk5IDI0YTYuMDU1NyA2LjA1NTcgMCAwIDAgNS43NzE4LTQuMjA1OCA1Ljk4OTQgNS45ODk0IDAgMCAwIDMuOTk3Ny0yLjkwMDEgNi4wNTU3IDYuMDU1NyAwIDAgMC0uNzQ3NS03LjA3Mjl6bS05LjAyMiAxMi42MDgxYTQuNDc1NSA0LjQ3NTUgMCAwIDEtMi44NzY0LTEuMDQwOGwuMTQxOS0uMDgwNCA0Ljc3ODMtMi43NTgyYS43OTQ4Ljc5NDggMCAwIDAgLjM5MjctLjY4MTN2LTYuNzM2OWwyLjAyIDEuMTY4NmEuMDcxLjA3MSAwIDAgMSAuMDM4LjA1MnY1LjU4MjZhNC41MDQgNC41MDQgMCAwIDEtNC40OTQ1IDQuNDk0NHptLTkuNjYwNy00LjEyNTRhNC40NzA4IDQuNDcwOCAwIDAgMS0uNTM0Ni0zLjAxMzdsLjE0Mi4wODUyIDQuNzgzIDIuNzU4MmEuNzcxMi43NzEyIDAgMCAwIC43ODA2IDBsNS44NDI4LTMuMzY4NXYyLjMzMjRhLjA4MDQuMDgwNCAwIDAgMS0uMDMzMi4wNjE1TDkuNzQgMTkuOTUwMmE0LjQ5OTIgNC40OTkyIDAgMCAxLTYuMTQwOC0xLjY0NjR6TTIuMzQwOCA3Ljg5NTZhNC40ODUgNC40ODUgMCAwIDEgMi4zNjU1LTEuOTcyOFYxMS42YS43NjY0Ljc2NjQgMCAwIDAgLjM4NzkuNjc2NWw1LjgxNDQgMy4zNTQzLTIuMDIwMSAxLjE2ODVhLjA3NTcuMDc1NyAwIDAgMS0uMDcxIDBsLTQuODMwMy0yLjc4NjVBNC41MDQgNC41MDQgMCAwIDEgMi4zNDA4IDcuODcyem0xNi41OTYzIDMuODU1OEwxMy4xMDM4IDguMzY0IDE1LjExOTIgNy4yYS4wNzU3LjA3NTcgMCAwIDEgLjA3MSAwbDQuODMwMyAyLjc5MTNhNC40OTQ0IDQuNDk0NCAwIDAgMS0uNjc2NSA4LjEwNDJ2LTUuNjc3MmEuNzkuNzkgMCAwIDAtLjQwNy0uNjY3em0yLjAxMDctMy4wMjMxbC0uMTQyLS4wODUyLTQuNzczNS0yLjc4MThhLjc3NTkuNzc1OSAwIDAgMC0uNzg1NCAwTDkuNDA5IDkuMjI5N1Y2Ljg5NzRhLjA2NjIuMDY2MiAwIDAgMSAuMDI4NC0uMDYxNWw0LjgzMDMtMi43ODY2YTQuNDk5MiA0LjQ5OTIgMCAwIDEgNi42ODAyIDQuNjZ6TTguMzA2NSAxMi44NjNsLTIuMDItMS4xNjM4YS4wODA0LjA4MDQgMCAwIDEtLjAzOC0uMDU2N1Y2LjA3NDJhNC40OTkyIDQuNDk5MiAwIDAgMSA3LjM3NTctMy40NTM3bC0uMTQyLjA4MDVMOC43MDQgNS40NTlhLjc5NDguNzk0OCAwIDAgMC0uMzkyNy42ODEzem0xLjA5NzYtMi4zNjU0bDIuNjAyLTEuNDk5OCAyLjYwNjkgMS40OTk4djIuOTk5NGwtMi41OTc0IDEuNDk5Ny0yLjYwNjctMS40OTk3WiIvPjwvc3ZnPg==&amp;logoColor=white"></a>
  <a href="https://www.hust.edu.cn/"><img alt="HUST Created Location" src="https://img.shields.io/endpoint?url=https%3A%2F%2Fgist.githubusercontent.com%2Fncepuee%2Fe394cf76b255550ed1db93e6a0f69ae1%2Fraw%2FHUSTBadge.json"></a>
</p>

<p align="center">
  <a href="https://github.com/ncepuee/TableView/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/ncepuee/TableView/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/ncepuee/TableView/releases/tag/1.5.1"><img alt="Release v1.5.1" src="https://img.shields.io/badge/Release-v1.5.1-117a65"></a>
  <a href="LICENSE"><img alt="License MIT" src="https://img.shields.io/badge/License-MIT-176bb5"></a>
  <a href="https://obsidian.md/download"><img alt="Obsidian Desktop 1.12.7+" src="https://img.shields.io/badge/Obsidian_Desktop-1.12.7%2B-7748e6?logo=obsidian&amp;logoColor=white"></a>
  <img alt="Windows macOS Linux" src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-0078D4">
  <a href="https://github.com/ncepuee/TableView/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/ncepuee/TableView?logo=github&amp;cacheSeconds=86400"></a>
</p>

<p align="center"><a href="https://github.com/ncepuee/TableView/releases/tag/1.5.1">下载</a> · <a href="#安装">安装</a> · <a href="#使用">使用</a> · <a href="wiki/Home-ZH.md">指南</a> · <a href="https://github.com/ncepuee/TableView/wiki/Home-ZH">Wiki</a> · <a href="CHANGELOG.md">更新日志</a> · <a href="https://github.com/ncepuee/TableView/issues">反馈</a></p>

## 概览

打开含有 Markdown 表格的笔记，在阅读视图或实时预览中就能看到三线表。可以让整篇论文使用同一线型，也可以只给某一张表换样式，保留其他表格的 Obsidian 原生外观。

<p align="center"><img src="docs/screenshots/preview-zh.png" width="660" alt="阅读视图中的周六面包店菜单和周末订单统计，使用虚构数据"></p>

可直接试用[中文示例](examples/Preview-ZH.md)或[英文示例](examples/Preview-EN.md)。两份笔记使用相同的虚构菜单和周末订单数据。

## 功能一览

| 功能 | 可以实现的效果 |
| --- | --- |
| 三线表排版 | 经典单线和 IEEE TIE 双线两种预设。去掉竖线和数据行之间的网格，保留顶线、表头分隔线和底线。 |
| 逐表与整篇设置 | 全局设置决定新笔记的默认样式。可让整篇笔记统一排版，也可以在同一篇里混排原生表格、单线表和双线表。 |
| 双语题注 | 支持中文、英文、罗马数字、章节编号、分行标题及行内公式。题注与表格保持紧凑间距，打印时隐藏编辑按钮。 |
| 独立对齐 | 表头居中。表内文字与数值可跟随 Markdown 列对齐，或统一左对齐、居中、右对齐。整表位置另行设置。 |
| 宽度与字体 | 按内容宽度显示或铺满正文。宽表可横向滚动。字体可选论文阅读、8 磅稿样或当前主题。 |
| 表格查看器 | 固定表头、冻结首列、跨列筛选、按数字排序，查看数值个数、均值和范围。筛选后可复制可见结果。 |
| 模板与 Excel | 从参数表、方法对比表、空白表格开始，也可以直接粘贴 Excel 的单元格区域并预览。 |
| 语言与视图 | 支持简体中文、English 或跟随 Obsidian。阅读视图和实时预览均可操作，源码模式保留原始 Markdown。 |

## 安装

支持 Windows、macOS 和 Linux 的 Obsidian 桌面版 **1.12.7 及以上版本**。插件 ID 为 `table-view`。

1. 从 [Table View v1.5.1](https://github.com/ncepuee/TableView/releases/tag/1.5.1) 下载 **main.js**、**manifest.json** 和 **styles.css**。
2. 在笔记库配置目录下新建 `plugins/table-view/`，把三个文件直接放进去。默认完整相对路径为 `.obsidian/plugins/table-view/`。
3. 重新加载 Obsidian，在 **设置 → 第三方插件** 启用 **Table View**。升级时先停用插件，只替换上述三个文件，再启用。保留 `data.json` 即可保留原有设置。

## 使用

| 想做什么 | 在哪里设置 |
| --- | --- |
| 设置单张表的线型 | 鼠标移到表格右上角，打开**选择表格显示方式**，选 **IEEE TIE · 双线**或**通用三线表 · 单线**并保存。两种样式均保留表头下的细线。 |
| 保留一张原生表 | 在**本表显示**中选 **Obsidian 原生**。改回**跟随本篇**可取消单表设置。 |
| 整篇使用同一种样式 | 打开笔记右上角 **⋯ → 本篇表格样式**，选好默认样式并打开**统一全篇**。关闭后原先的逐表设置会恢复。 |
| 添加或移除题注 | 打开**选择表格显示方式 → 表格题注**，移除前先核对预览。没有题注的表也可以点加号添加。 |
| 文字和数值一起居中 | 点题注旁的铅笔，把**表内文字与数值**设为**居中**。**整表位置**控制表格在页面上的位置，两项可以分别设置。 |
| 查看长表 | 运行**查看与筛选表格**，可排序、搜索、冻结首列、复制为 Markdown 或 Excel 可粘贴的数据，原表行序保持不变。 |
| 新建表格 | 在编辑器中运行**插入论文表格或粘贴 Excel 数据**，选择模板或粘贴矩形数据，确认预览后插入。 |

<p align="center"><img src="docs/screenshots/table-style-zh.png" width="47%" alt="选择单线或双线并添加题注"> <img src="docs/screenshots/caption-zh.png" width="47%" alt="分别设置题注、文字与数值对齐和整表位置"></p>

### 默认设置和题注

首次启用时，全部笔记使用双线样式，整表和表头居中，表体沿用 Markdown 列对齐。可在 **设置 → Table View** 调整默认值，或把界面语言切换为简体中文或英文。要排除某篇笔记，可在其属性中设置 `cssclasses: [table-view-off]`。要按需启用，请改用**仅指定笔记**，并在目标笔记的 `cssclasses` 里加入 `table-view`。

题注是写在表格上方的普通 Markdown 文本。中文可写成 `**表 1　周六面包店菜单**`。英文表号另起一行显示时，表号行末保留两个空格。点铅笔保存后仍停留在表格附近。详见[题注示例和重置方法](wiki/Usage-Guide-ZH.md)。

### 在空白笔记里试一下

将下面的内容粘贴到新笔记，切换到阅读视图。点击铅笔即可修改表题，或将价格这一列和其他单元格一起居中。

```markdown
**表 1　周六面包店菜单**

| 品名 | 规格 | 价格（美元） |
| :--- | :---: | ---: |
| 黑麦面包 | 1 条 | 6.30 |
| 柠檬挞 | 1 片 | 2.40 |
| 燕麦饼干 | 1 块 | 1.80 |
```

### 不改变原表顺序，按价格排序并复制

从左侧工具栏或命令面板打开**查看与筛选表格**。连续点击价格列表头，依次切换升序、降序、原始顺序。在英文示例中搜索 `Lemon`，点**复制到 Excel** 或 **复制 Markdown**，再对选中的结果按 **Ctrl+C** 或 **Cmd+C**。

![查看器按价格排序并显示数值统计](docs/screenshots/inspector-zh.png)

### 使用范围和快捷操作

- 命令面板搜索 **Table View** 可找到全部六条命令，包括**切换双线与单线**和**编辑表格题注与对齐方式**。详见[命令速查](wiki/Command-Reference-ZH.md)。
- Excel 粘贴使用带表头的矩形制表符数据，支持 2–40 列、最多 500 行数据和 20 万字符。插件不直接读取工作簿或执行公式。
- 切回 **Obsidian 原生** 时，字体、边框和对齐方式由主题决定。再次切回三线表时可恢复原有排版偏好。

## 隐私与恢复

插件离线运行，无需账号、网络服务或遥测，不自动读取剪贴板。外观偏好保存在插件的 `data.json`。切换样式保持原文不变。确认插入表格、编辑或移除题注时会写入 Markdown。保存带旧版对齐注释的题注时，会一并移除该注释。插件不会批量迁移笔记。

编辑视图下可直接撤销。阅读视图中已保存的修改，可再次点铅笔改回，或从文件历史版本恢复。停用插件后，表格恢复主题外观，已写入的文字保留。移动笔记、修改表头或手工改表号后，可能需要[重新设置单表样式](wiki/Troubleshooting-ZH.md)。

## 开发

使用 Node.js 24 和仓库内的锁文件。

```sh
npm ci
npm audit
npm run lint
npm test
npm run package
npm run verify
```

打包后可在 `dist/` 找到安装目录、ZIP 和 SHA-256 校验清单。另见[架构说明](wiki/Architecture-Overview-ZH.md)、[桌面验证](docs/VERIFICATION.md)、[贡献指南](CONTRIBUTING.md)和[安全政策](SECURITY.md)。

## 许可证与致谢

源码按 [MIT 许可证](LICENSE) 公开，分发时请保留版权和许可声明。表格查看器的功能设计参考了 [Rich Table](https://github.com/SdKay/obsidian-rich-table)，代码与样式由 Table View 独立实现。桌面测试脚本基于 MIT 许可的 [Figure View](https://github.com/ncepuee/FigureView) 改编。IEEE TIE 预设用于预览论文表格，投稿排版请以目标期刊模板为准。
