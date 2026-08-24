# dsh-image-creator

GPT-Image2 提示词画廊 — DeepSeek Harness web 客户端插件。仿 [gpt-image2.canghe.ai](https://gpt-image2.canghe.ai/) 的呈现形式，把 [awesome-gpt-image-2](https://github.com/freestylefly/awesome-gpt-image-2) 数据集（`src/awesome-gpt-image-2/data` 下的 `cases.json` + `images/`）渲染成一个悬浮在 DSH 页面上方的画廊层：半透明遮罩 + 居中面板（自带 sticky 顶栏，面板整体滚动），原页面在面板四周保持可见，点遮罩或 Esc 关闭。

## 功能

- **Hero 指标**：529 案例 / 13 分类 / 22 模板，GitHub 与原站入口
- **精选条**：featured 案例横滑（点图进预览）
- **筛选**：全文搜索（标题/Prompt/来源/标签）+ 分类/风格/场景下拉 + 分类 chips（带计数）
- **案例网格**：懒加载图片、Prompt 预览、标签、GitHub 溯源；分页渐进渲染（每页 48）
- **试一试（生图）**：卡片/预览的「⚡ 试一试」打开生成面板 — 左侧可编辑提示词 + 生成按钮，右侧展示结果；后台串行执行 `ollama run draw <提示词>`（5 分钟超时），CLI 输出按 整体 base64 / 内嵌 base64 段 / 图片文件路径 三种方式解析；每个案例最近一次结果缓存在浏览器（最多 12 条）
- **中文翻译**：数据优先读取 `cases_with_trans.json`（缺失自动回退 `cases.json`）；试一试面板「中文」按钮在 英文原文 ↔ 中文翻译 间切换，两边都可编辑，生成使用当前显示文本；无翻译的案例按钮禁用并提示
- **环境自检（ollama + draw）**：宿主端启动即探测本机 ollama（127.0.0.1:11434，`OLLAMA_HOST` 可覆盖）与 draw 模型；模型缺失时自动后台执行 `ollama pull x/z-image-turbo` → `cp` 改名为 `draw` → `rm` 清理中间标签；「试一试」仅在环境就绪时进入生成面板，未就绪时点击弹出引导（安装/启动 ollama + 一键下载 draw，含进度条与日志尾）
- **AI 语义筛选（✨ AI）**：搜索框输入任意描述（中英文皆可），点「✨ AI」按钮 → 宿主端把 529 个案例压成一行一案的目录（id/标题/分类/标签/Prompt 预览）交给 dsh 的 llm 服务（`ctx.llm.stream`），模型按语义相关性返回排序后的案例 id（最多 24 条）；**模型优先用当前活动会话正在使用的模型**（经 `/api/session.list` 最新会话 → `/api/session.models` 当前选择解析，30s 缓存，GUI 里切模型即时跟随），其次行配置 `llmProvider`/`llmModel`，最后第一个 provider；结果横幅 + 排名顺序渲染（显示所用模型与来源），分类/风格/场景筛选可叠加；编辑搜索词或点「✕ 清除」退出；查询结果缓存（最近 32 条，忽略大小写）
- **大图预览**：完整 Prompt（可滚动/复制）、来源链接、←/→ 键在筛选结果中翻页、Esc 关闭
- **模板区**：22 套工业级模板卡片（useWhen / guidance / 防坑清单可展开 / exampleCases 点击直达案例 / GitHub 文档锚点）

## 数据路由（宿主半边 `index.js`）

| 路由 | 内容 |
|---|---|
| `GET /image-gallery/` | 索引 JSON |
| `GET /image-gallery/cases.json` | 529 条案例 |
| `GET /image-gallery/style-library.json` | 分类法 + 模板 |
| `GET /image-gallery/images/*` | 案例图与分类封面（immutable 缓存） |
| `GET /image-gallery/cases_with_trans.json` | 带翻译数据集（每案例 `prompt_zh`），由翻译脚本生成 |
| `POST /image-gallery/generate` | `{prompt, caseId}` → 串行调用 `ollama run draw`，返回 `{ok, image: dataURL}` |
| `GET /image-gallery/ollama-status` | 探测 ollama 运行状态 + draw 模型是否就绪 + 后台下载进度（4s 缓存） |
| `POST /image-gallery/ollama-ensure` | 触发 draw 模型准备（幂等：已就绪直接返回；缺 ollama 返回 need:ollama）；同源校验 |
| `POST /image-gallery/smart-search` | `{query}` → dsh llm 语义排序（活动会话模型优先），返回 `{ok, ids[≤24], provider, model, routeSource}`；同源校验；90s 超时；查询缓存 |

数据根默认 `<pluginRoot>/src/awesome-gpt-image-2/data`；可在 profile patch 里用 `dataRoot` 覆盖（相对插件包解析）。AI 筛选模型优先级：当前活动会话的选择 > 行配置 `llmProvider` + `llmModel` > 第一个 provider 及其第一个模型。已做目录穿越防护与扩展名白名单。

## 批量翻译（生成 cases_with_trans.json）

```bash
node scripts/translate-cases.mjs                       # 全量（断点续跑，可 Ctrl-C 中断）
node scripts/translate-cases.mjs --limit 5             # 先试 5 条
node scripts/translate-cases.mjs --only 373,17         # 指定案例
node scripts/translate-cases.mjs --model ornith-1.5:35b --ctx 8192
```

通过本机 ollama（默认 http://127.0.0.1:11434）把每个案例的英文 Prompt 批量翻译成简体中文，写入 `src/awesome-gpt-image-2/data/cases_with_trans.json`（原信封不变，每案例新增 `prompt_zh`）。特性：断点续跑（已翻译跳过）、每 5 条增量落盘、Ctrl-C 安全退出、原子写（tmp+rename）、健全性校验（CJK 占比防回显英文）、失败重试 2 次后留给下次。529 条长文本本地推理预计需数小时。注意本机 ollama 对 qwen3.8 报 unknown renderer，需 `--model` 选可用文本模型（如 ornith-1.5:35b）。

## 安装

```bash
dsh plugin --profile web add link:/Users/clark/code/dsh-image-creator
# 重启 dsh web 生效（client 模块在启动时扫描）
```

侧边栏底部出现「图片画廊」按钮，点击在页面上方浮出居中画廊面板（96vw × 92vh 以内）。面板自身滚动展示全部内容：顶栏与筛选条 sticky 固定，内容区下滚加载。Esc / 点遮罩 / 顶栏 ✕ 关闭，原页面不被替换。

## 结构

```
package.json        # dsh.bundle.patch + dsh.client（web 平台，立即注入）
cordis.patch.yml    # profile 层：插入 image-creator 行
index.js            # 宿主半边：webServer 前缀路由（守卫式注册，非 web profile 下空转）
client.js           # 浏览器半边：sidebar.footer.action 启动器 + shell.overlay 悬浮画廊层
scripts/translate-cases.mjs  # 独立翻译脚本：cases.json → cases_with_trans.json
src/awesome-gpt-image-2/   # 数据集 data/（cases + style-library + images，取自上游仓库后仅保留数据与 LICENSE）
docs/               # 数据结构逆向文档
```
