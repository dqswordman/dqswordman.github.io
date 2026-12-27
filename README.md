# Wenzhang Du · Research Homepage

[中文主页](https://dqswordman.github.io/zh/) · [English homepage](https://dqswordman.github.io/) · [GitHub 个人页](https://github.com/dqswordman)

从[精选研究](https://dqswordman.github.io/zh/research/#selected)进入项目概览，浏览[论文目录](https://dqswordman.github.io/zh/#publications)、[双语技术报告](https://dqswordman.github.io/zh/technical-reports/)或[开源项目](https://dqswordman.github.io/zh/open-source/)。

## 本地运行

需要 **Node.js 22 或更新版本**。项目没有 npm 运行依赖，也不需要 Ruby、Jekyll 或 `npm install`。

```powershell
# 监听内容与源文件变化；修改后刷新浏览器
npm run dev

# 构建、运行测试、检查输出
npm run verify

# 预览当前源码生成的站点
npm run preview
```

默认预览地址为 `http://127.0.0.1:4173/`。更换端口：

```powershell
npm run dev -- --port 4174
```

`npm run build` 只输出到 `dist/`。构建过程只清理该固定目录，不读取或清理共享缓存。

## 内容维护

| 文件                        | 用途                                                       |
| --------------------------- | ---------------------------------------------------------- |
| `content/profile.json`      | 个人资料、中英文文案与 News 时间轴                          |
| `content/publications.json` | 正式论文元数据、录用日期来源与已公开入口                    |
| `content/projects.json` | 项目稳定 ID、双语概览、适用范围与已公开的报告清单               |
| `content/technical-reports/` | 双语报告正文、分节、图表、复现说明及证据链接               |
| `src/render.mjs`            | 通用页头和页脚、页面分发、SEO 与结构化数据             |
| `src/components.mjs`        | 学术主页山峰标识、原创图标、WD 标识和历史书封面图形                            |
| `src/styles.css`            | 响应式设计、无障碍状态与打印样式                           |
| `src/home.mjs`、`src/home.css` | 首页排版、代表作、时间轴和论文库 |
| `src/ui.mjs`、`src/client.js` | 双语界面、导航、语言切换与复制功能 |
| `src/home-client.js` | 首页论文检索、锚点展开与 News 年份切换 |
| `src/research-art.mjs` | 为公开代表作生成独立的 SVG 示意图 |
| `src/filter.mjs`            | 搜索匹配与可分享的筛选状态                                 |
| `src/visitors.mjs`          | 真实访客统计、线上域名判断与失败回退                       |
| `src/experience.mjs`       | 共用动效开关、进入反馈、图形景深、阅读进度线与返回顶部     |
| `src/experience.css`       | 主页的视觉细节、动效与打印回退                             |
| `scripts/`                  | 构建、开发服务器、输出校验和品牌素材工具                   |
| `public/`                   | 原样复制到发布目录的静态资源                               |

修改个人资料时，同时维护 `locales.en` 与 `locales.zh`，并更新 `updated`。WSDM 记录了已录用稿，PAIRSAFE 条目链接到 ACL Anthology 长文及其页码。GPA 按本人要求简写为 **3.5/4**。

首页首屏展示研究者姓名、当前科研方向与阶段，`featured` 决定精选项目及展示顺序。每个项目的双语短标题和问题来自 `profile.locales[语言].highlights[项目 ID]`。未配置短文案的项目使用目录标题和摘要。插图仅用于说明研究问题，不表示实验数据。分享卡与图标的生成步骤见下方“视觉资源与打印”。

精选研究下方的可折叠区域展示 `featured` 中第一篇有技术报告的论文。若要预览一张报告表格，可在表格中用 `previewColumn` 指定数值列（从 0 开始，第 0 列是行标签）。预览直接使用表内数据，并链接到报告对应小节。没有预览列时显示报告摘要。

科研历程下方的 News 默认展示三条最新消息，可按年份切换、展开完整时间轴并跳转到对应论文。论文录用消息由 `acceptedDate` 自动生成，日期统一显示为 `YYYY-MM-DD`。其他有确切日期的近况可放入 `profile.json` 的 `news` 数组，使用 `title`、`text` 保存中英文。

会议论文排序与年份筛选采用录用日期，预印本使用首版发布日期。会议届次保存在 `year`，用于会议名称和学术引用。例如 WSDM 2027 的录用消息归入 2026 年。收件时间统一按本人确认的 America/Tijuana 时区换算，时区保存在 `acceptanceTimeZone`。IBSR 和 Structure-Aware 两篇按本人指定，参照同届 iEECON 2026 的 **2026-01-09** 记录日期，使用 `acceptedDateBasis: "same-conference"` 保存这一来源。尚未取得日期的记录可留空，取得录用日期后自动进入时间轴。

视觉和交互增强共用原生浏览器模块，没有新增运行时依赖。右下角可以暂停动效；系统设置为减少动态效果时自动采用静态模式。装饰动画只在图形可见且页面处于前台时运行。正文始终可见，不以等待动画为阅读条件。动效偏好保存在本机浏览器，未开放本地存储时仍能使用当页功能。模块与样式参与内容哈希，根路径和项目子目录使用同一构建逻辑。

添加论文示例：

```json
{
  "id": "stable-paper-id",
  "title": "The exact publication title",
  "authors": ["Wenzhang Du", "Another Author"],
  "venue": "Conference",
  "year": 2027,
  "group": "major",
  "topics": ["evaluation"]
}
```

`id` 用于论文深链接，需保持唯一和稳定。会议名填在 `venue`，届次填在 `year`。`group` 可选 `major`（主要发表）、`ei`（EI 会议论文）或 `preprint`（预印本）。WCCI 下的 CEC、IJCNN 与 IGARSS 归入主要发表。`topics` 支持 `evaluation`、`earth`、`efficient`、`applied`。arXiv 条目使用 `status: "preprint"`、`preprintId`、首版 `postedDate` 和论文摘要页 `publicationUrl`。

已录用、尚未正式发表的论文使用 `"status": "accepted"`，已核实的首次通知接收日期填入 `acceptedDate`（必须为完整日期），正式发表后改为 `"status": "published"`。列表展示标题、会议与接收日期，完整作者和发表状态保留在可展开引用中。`affiliation` 可保存论文对应身份。PAIRSAFE 的录用日期为 **2026-09-08**，WSDM 的录用日期为 **2026-11-03**，会议届次为 [WSDM 2027](https://www.wsdm-conference.org/2027/)。

在 `content/projects.json` 登记稳定的项目 `id`、双语 `title` 和 `summary`。关联论文用 `publicationId`，独立项目则直接填写 `authors`。按展示顺序将已公开的文档放入 `reports`，每项填写 `id` 和 `type`。类型支持 `paper-companion`、`technical-report`、`research-note` 和 `replication-report`。独立报告可以先于论文发表，也可以只提供正文与来源。首页精选由 `profile.featured` 的项目 ID 与顺序决定。

将双语正文保存为 `content/technical-reports/<报告 ID>.json`，沿用 `locales`、`sections`、`metrics` 和 `sources`。网页报告的版本、首发与更新日期分别填在 `article.version`、`published`、`updated`。稿件日期可另填 `manuscriptDate`，`artifact` 链接固定软件版本。[WSDM 报告](content/technical-reports/decision-sufficiency.json)

首页论文库可按中英文项目名、论文题名、作者、年份和方向检索。EI 分组在脚本生效时默认收起，命中筛选或收到论文锚点时自动展开。禁用脚本时所有分组均可直接阅读。

研究项目、技术报告和开源项目共用「精选研究」「开放研究报告」「其他项目」三个栏目。精选顺序取自 `profile.featured`。研究目录的标题打开项目概览，报告目录的标题打开当前语言的正文，开源目录的标题直达 GitHub 仓库。开源条目还列出已公开的固定版本、复现指南、Hugging Face 和技术报告。

在报告目录选择「按会议分级」可按 CCF 级别、其他会议、预印本及独立报告浏览。经核实的会议在论文记录填写 `venueRank`（A、B 或 C）。读者可以组合关键词 `q`、分级 `tier`、会议或平台 `venue`、文档类型 `type`，并在每组内按首发或更新日期排序。分组、筛选和排序随地址分享，切换语言时保留。[按研究栏目浏览](https://dqswordman.github.io/zh/technical-reports/) · [按会议分级浏览](https://dqswordman.github.io/zh/technical-reports/?group=tier)

正式论文继续遵循从 WSDM 2027 起的配套约定。录用日期为 **2026-11-03** 及以后的论文同时提供公开 `codeUrl` 和登记为 `paper-companion` 的双语伴读。论文目录、复制引用和搜索共用同一会议名称。

构建为两种语言分别生成项目目录 `/research/`、项目页 `/research/<项目 ID>/`、报告目录 `/technical-reports/`、报告页 `/technical-reports/<报告 ID>/` 及开源目录 `/open-source/`。已有论文和报告的深链接保持有效。旧首页锚点 `#technical-reports` 与 `#open-source` 会转到相应目录。

WSDM 的三张网页图和六张数据表来自公开的 `v1.0.0` 复现归档。使用有 NumPy 和 Matplotlib 的 Python 3.9 或更新环境，在站点仓库运行 `python scripts/render-wsdm-figures.py --artifact ../rag-decision-sufficiency` 可重新生成。脚本固定读取该版本的 Git 对象，核对归档 P1 掩码、策略对比与选例。站点构建直接使用提交的图片和表格数据。论文各表的原始设置与输出对应关系见 [复现指南](https://github.com/dqswordman/rag-decision-sufficiency/blob/main/docs/reproduction.md)。

如有已经核实的 Google Scholar 链接，可增加 `scholarUrl`；否则自动生成按完整标题检索的 Scholar 入口。引用复制使用记录中的作者、标题、会议与年份。当前资料没有 DOI、论文 PDF 或可下载 CV，页面不生成这些信息或空链接。最初若只记录了一名作者，请核实完整作者列表后直接补充数据。

论文年份、总数和分组均由数据自动计算。搜索支持标题、作者、会议、年份及方向名称，多关键词以 AND 方式组合。年份、方向与查询同步到网址，可分享，也会随语言切换保留。

## 发布到 GitHub Pages

仓库已提供 `.github/workflows/pages.yml`。在仓库的 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**。这是采用自定义静态构建流程所需的发布源设置，参见 [GitHub 官方文档](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

工作流会在 Pull Request 上校验；提交到 `main` 时，在校验通过后上传 `dist/` 并部署。也可以手动触发工作流。它不写入源码分支，不创建统计分支，也不需要 Scholar Secret。

发布时将远端 Pages 的构建模式切换为 GitHub Actions，再推送到 `main`，并确认部署工作流通过。`content/profile.json` 中的 `url` 应与实际站点来源一致，当前为 `https://dqswordman.github.io`。

如果将来部署到项目子目录，可设置 `BASE_PATH`，并在工作流构建步骤中设置同一个值：

```powershell
$env:BASE_PATH = '/research'
npm run verify
npm run preview
# 地址变为 http://127.0.0.1:4173/research/
```

`profile.url` 保持域名来源；路径前缀由 `BASE_PATH` 管理。清除当前 PowerShell 会话的前缀可执行 `$env:BASE_PATH = ''`。

## 兼容与体验

- `/about/`、`/about.html` 及对应中文地址重定向至首页；启用 JavaScript 时保留查询参数与锚点。
- 旧的 `#about-me`、`#news`、`#research-profile`、`#publications`、`#honors-and-awards`、`#education`、`#internships`、`#skills` 全部保留。
- 无 JavaScript 时可阅读全部资料、展开引用并使用导航与外部链接；增强控件会隐藏。
- 剪贴板被拒绝或不可用时，打开可手动选择文本的原生对话框。
- 打印个人资料时包含完整论文列表，不受当前筛选影响。
- 支持键盘焦点、跳至正文、手机菜单、减少动态效果与原生 404 页面。
- 字体、图形、样式与主站脚本均从本站加载；页面内容和主要交互不依赖访客统计服务，也不依赖远程字体或引用抓取。

## 访问统计

页脚显示全站访客数（UV）与访问量（PV），计数来自 [Busuanzi 原服务](https://busuanzi.ibruce.info/)。统计模块是本项目独立实现，只向服务请求站点级计数，不加载旧主题或旧统计脚本。UV 按服务自身口径去重，不能视为精确的现实人数。

- `profile.json` 中的 `visitorStats.enabled` 控制是否启用。
- 仅在 HTTPS 且来源与 `profile.url` 完全相同时发起请求；localhost、预览域名、文件预览、404 和中英文论文竞技场不计数。
- 中英文共享站点统计，搜索、筛选和锚点切换不会额外发起计数请求。
- 请求只发送站点来源作为 Referer，不发送搜索词或锚点。
- 本地显示“上线后显示真实统计”；加载失败或超过 8 秒时显示不可用状态，数字保留为破折号。
- 未启用 JavaScript 时显示说明；不会用本地存储或写死的数字模拟访客数。

上线后由真实访问产生或继续累积服务端计数。第三方服务可能被网络或浏览器扩展阻止，这不会影响主页其他功能。

旧版使用同一 Busuanzi 服务、同一站点域名，所以新版直接继续读取已有累计值。本人在发布前提供的历史快照为 **127 位访客 / 170 次访问**；该快照仅作为迁移记录，不在实时计数上重复叠加，也不重置服务端数据。

## 校验

```powershell
npm test       # 自动先构建，再运行 Node 原生测试
npm run check  # 检查已有 dist 输出
npm run verify
```

校验包括内容字段与地址格式、HTML 转义、论文迁移、双语输出、组合筛选、查询参数、404、旧地址、预览服务器、内部链接、结构化数据、图标文件与压缩传输预算。真实浏览器回归和无障碍检查记录见 [重构说明](docs/rebuild-notes.md)。

### 视觉资源与打印

首页默认显示日景。顶部的月亮按钮可切换夜景，再次点击太阳按钮即可返回日景。选择保存在浏览器的 `wd-theme` 中。两种语言共用这项设置。禁用脚本时仍可阅读日景版、展开原生导航和查看全部公开论文。

首页按主题加载 `public/assets/summit-day.webp` 或 `summit-night.webp`。宽度不超过 740 像素时使用相应的 `-small.webp`。若调整分界值，请同步修改 `src/render.mjs` 的预加载条件和 `src/home.css` 的媒体查询。三幅研究示意图由 `src/research-art.mjs` 生成。打印个人资料时会列出全部公开论文，原网页的筛选和展开状态会保留。

日常构建直接使用仓库内的图标和双语分享卡。更换图形时运行 `node scripts/brand-svg.mjs` 生成 SVG。若本机可用 Playwright 和 Chromium，可一并生成中英文 **1200 × 630** PNG 分享卡、**180 × 180** Apple Touch 图标和 ICO。

```powershell
node scripts/brand-svg.mjs --png
node scripts/brand-ico.mjs public/assets/apple-touch-icon.png
```

可用 `CHROMIUM_PATH` 指定已安装的浏览器，用 `PLAYWRIGHT_MODULE` 指定本机模块。原来的个人头像保留在 `public/assets/avatar.jpg`，学术主页使用山峰与太阳标识。

## 源码与许可

本次重构移除了旧主题的模板、SCSS、jQuery 及插件、图标字体、赞助配置、旧文档与抓取工作流。保留的是个人资料、论文记录、头像，以及项目原有 MIT 许可证。Git 历史仍保留，方便追溯资料来源；当前页面实现独立于旧主题。详见 [重构说明](docs/rebuild-notes.md)。

## 论文竞技场

当前阶段为 [Stage 2](https://dqswordman.github.io/zh/#stage-2)，第一阶段为 [Stage 1](https://dqswordman.github.io/zh/#stage-1)。首页锚点与榜单的 `phase` 参数均使用 `researchPhases` 的 `id`。更新阶段归属时保留每篇论文的稳定 ID。旧版阶段链接由 `src/client.js` 转到新地址，查询条件和榜单位置一并保留。

首页的[科研历程](https://dqswordman.github.io/zh/#research-journey)独立于教育与研究经历。两种语言共用 `content/profile.json` 中的 `researchPhases`，按最近阶段在前排列。首屏与竞技场都链接到同一时间轴。阶段成果通过公开研究项目 ID 生成对应语言的链接。

[论文竞技场](https://dqswordman.github.io/zh/paper-arena/#leaderboard)默认展示已公开论文和预印本。公开榜单单独连续排名。首页标记、科研阶段篇数、可选分数和分布图都只使用当前可见范围的数据。筛选支持 `phase`、`score`、`tier`、`q` 和 `sort`。未公开论文需要六位数字密码。旧版全部榜单和匿名条目的链接也会先要求解锁。

解锁后可以切换到未公开论文或完整榜单，显示原始顺位。未公开论文仍以 TBD 匿名显示。切回公开论文、点击重新上锁、切换语言、刷新或离开本页会清除解锁状态。密码只在当前页用于解密，不进入网址或浏览器存储。GitHub Pages 静态页面不能提供服务端鉴权或限制离线尝试。历史提交和已经分发的副本仍可能保留旧版公开的信息。

### 更新评阅记录

- `content/paper-arena.json` 仅保存版本、标准、日期及公开作品的评阅数据。`content/paper-arena.sealed.json` 保存受保护的完整评阅顺序和评分。普通构建直接校验并发布密文，无需提供密码。
- 先在受控的本机目录准备仓库外的文件路径。运行 `node scripts/pack-arena.mjs export <本机私有路径.json>`，在终端提示时输入密码。导出命令不会覆盖已有文件。
- 本地完整记录只使用稳定 ID、原顺位、分数、档位和已知的科研阶段 `phaseId`。第 5、6 档的 `score` 为 `null`。匿名记录获得公开身份后，保留 ID 并通过 `workId` 关联公开作品。排除 EI 会议论文、开放研究报告和明确标记 `arenaEligible: false` 的作品。范围内待评的公开作品由目录生成。
- 运行 `node scripts/pack-arena.mjs pack <本机私有路径.json>` 并在终端两次输入密码。该命令校验评阅数据、生成加密档案并同步公开排名。执行 `npm run verify`，验证两种语言的公开视图、解锁、筛选和重新上锁后，一起提交两个 JSON 文件。密码、导出文件、未公开稿件题名、原稿、评语及其链接都留在仓库外。

## 开放研究报告

完整的社区研究报告在 `content/projects.json` 使用 `collection: "open-research"`。原稿下载来自 `public/assets/reports/<项目>/manuscript.pdf`。中英文伴读共用 `content/technical-reports/<项目>.json`。两个语言目录、报告检索和主页栏目都从这些记录生成。首页精选由 `content/profile.json` 的 `featured` 明确指定。[公开目录](https://dqswordman.github.io/open-research/)
