# awesome-gpt-image-2 图片内容资产 · 数据结构描述文档

> 依据源码仓库 `freestylefly/awesome-gpt-image-2` 逆向整理（整理时完整 clone 于 `src/awesome-gpt-image-2`，现已清理，仅保留 `data/` 与 `LICENSE`）。
> 覆盖：内容资产源头格式、静态 JSON 结构、Supabase 数据库 Schema、前端本地存储、API 载荷。
> 所有字段名与取值均来自源码（`scripts/generate-site-data.mjs`、`data/*.json`、`supabase/migrations/*.sql`、`src/main.jsx`、`api/*.js`），非推测。

---

## 0. 数据流总览（理解结构的前提）

该项目的图片内容资产**不是手工维护 JSON，而是从 Markdown 文档自动生成的**：

```
docs/gallery-part-1.md ─┐
docs/gallery-part-2.md ─┼─→ scripts/generate-site-data.mjs ─→ data/cases.json（529 案例，1.3MB）
docs/gallery.md（分类映射）┘                                        ↑ 读取
data/style-library.json（手工维护的分类/风格/场景/模板）──────────────┘
        │
        └─→ scripts/generate-style-skill.mjs ─→ agents/skills/gpt-image-2-style-library/（Agent Skill）

前端 src/main.jsx 启动时 fetch("/cases.json") + fetch("/style-library.json")
用户运行时数据（账户/收藏/生图计费）→ Supabase Postgres（12 张表）+ localStorage
```

**图片本体永远只是静态文件**（`data/images/case{N}.jpg`，约 530 张 + 分类封面），任何数据结构中只存路径字符串。

---

## 1. 案例资产 Case（核心图片内容资产，529 条）

### 1.1 源头格式：Markdown 文档块（真正的"单一事实来源"）

每个案例是 `docs/gallery-part-{1,2}.md` 中的一个锚点块：

```markdown
<a name="case-532"></a>

### 例 532：六宫格柠檬饮料微缩广告

![六宫格柠檬饮料微缩广告](../data/images/case532.jpg)

**来源：** [@ou_zhen599](https://x.com/ou_zhen599/status/2091160215928574397)

**提示词：**

```text
Create a Cannes-level premium summer beverage campaign poster ...
（完整 Prompt，单条可达 8000+ 字符）
```
```

解析规则（`generate-site-data.mjs`）：

| 字段 | 提取方式 |
|---|---|
| `id` | 锚点 `<a name="case-N">` 中的 N |
| `title` | `### 例 N：标题` |
| `image` | 块内第一个 Markdown 图片，`../data/` 重写为 `/`；缺省回退 `/images/case{id}.jpg` |
| `imageAlt` | 图片 alt 文本，缺省 = title |
| `prompt` | `**提示词：**` 后的 \`\`\`text 代码块 |
| `sourceLabel/sourceUrl` | `**来源：**` 行的 Markdown 链接；无链接时 label="Community"、url="" |
| `category` | **优先** `docs/gallery.md` 中 `<a name="cat-...">` 分节到 case 链接的人工映射；缺失时按标题+Prompt 关键词规则推断，兜底 `"Other Use Cases"` |
| `styles/scenes` | **全部为关键词自动推断**（非人工标注）：用 style-library 中各维度的 `keywords` 对 `title+prompt` 做小写包含匹配，按固定优先级取前 3 个；无命中时 styles 兜底取 category 首词（Posters→Poster），scenes 兜底 `"Creative"` |
| `featured` | 脚本内硬编码精选 ID 集合（26 个） |
| `githubUrl` | 拼接 `.../blob/main/docs/gallery-part-{part}.md#case-{id}` |

### 1.2 生成结构：`data/cases.json`

外层信封：

```typescript
interface CasesPayload {
  repository: string;      // "https://github.com/freestylefly/awesome-gpt-image-2"
  totalCases: number;      // = cases.length，当前 529
  categories: string[];    // 从 cases 去重升序（当前 13 个）
  styles: string[];        // 去重升序（19 个）
  scenes: string[];        // 去重升序（10 个）
  cases: Case[];           // 按 id 降序（新案例在前）
}
```

案例条目（529 条全部字段 100% 出现，无可选字段）：

```typescript
interface Case {
  id: number;              // 正整数，GitHub 文档锚点 case-{id}，收藏/生图外键
  title: string;           // 中文标题
  image: string;           // 站内路径 "/images/case532.jpg"
  imageAlt: string;        // 无障碍文本（= title）
  sourceLabel: string;     // 原作者，如 "@ou_zhen599"；无来源时 "Community"
  sourceUrl: string;       // 原帖链接；可为 ""
  prompt: string;          // 完整可复制 Prompt（换行分段，可达 8000+ 字符）
  promptPreview: string;   // prompt 压平换行后 slice(0, 220)，列表卡片用
  category: string;        // 单值，13 分类枚举之一（信封 categories 的元素）
  styles: string[];        // 多值，1~3 个视觉风格（信封 styles 的元素）
  scenes: string[];        // 多值，1~3 个应用场景（信封 scenes 的元素）
  featured: boolean;       // 是否精选（首页 Hero 5 个 + 热门条 8 个从精选中取）
  githubUrl: string;       // 溯源到仓库文档锚点
}
```

13 个 category 枚举值（排序后）：
`Architecture & Spaces / Brand & Logos / Characters & People / Charts & Infographics / Documents & Publishing / History & Classical Themes / Illustration & Art / Other Use Cases / Photography & Realism / Posters & Typography / Products & E-commerce / Scenes & Storytelling / UI & Interfaces`

---

## 2. 风格库资产 style-library.json（手工维护的"分类法 + 模板"）

外层：

```typescript
interface StyleLibrary {
  version: number;                        // 1，语义版本号
  repository: string;
  templateDocument: string;               // "docs/templates.md" —— 模板 Prompt 正文所在文档
  tagLabels: Record<string, LocalizedText>;  // 24 个模板 tag 的双语标签（Art/Campaign/Chart/...）
  categories: LibraryCategory[];          // 13 个
  styles: LibraryTerm[];                  // 19 个
  scenes: LibraryTerm[];                  // 10 个
  templates: Template[];                  // 22 套
}

type LocalizedText = { en: string; zh: string };
```

### 2.1 分类条目（带封面与双向锚点）

```typescript
interface LibraryCategory {
  id: string;              // "cat-ui"
  value: string;           // "UI & Interfaces" —— 与 Case.category 匹配的键
  anchor: string;          // 案例文档锚点（gallery.md 分节）
  templateAnchor: string;  // 模板文档锚点 "tpl-ui"（分类 ↔ 模板组互链）
  cover: string;           // 封面图路径 "/images/category-covers/ui.jpg"
  title: LocalizedText;
  description: LocalizedText;
}
```

### 2.2 风格 / 场景词条（含搜索关键词，驱动自动标注）

```typescript
interface LibraryTerm {
  id: string;              // "3d" / "creative"
  value: string;           // "3D" / "Creative" —— 与 Case.styles/scenes 匹配的键
  title: LocalizedText;
  keywords: string[];      // 关键词（中英混合），如 3D → ["3d","toy","render","玩具"]
}                          //   生成脚本用它给案例自动打 styles/scenes 标签；也用于搜索
```

### 2.3 模板条目（22 套，方法论资产）

```typescript
interface Template {
  id: string;              // "ui-screenshot-system"
  anchor: string;          // 指向 docs/templates.md 的锚点（Prompt 正文在文档里，JSON 不含 prompt）
  cover: string;           // 封面直接复用案例图 "/images/case17.jpg"
  title: LocalizedText;
  description: LocalizedText;
  category: string;        // 与 Case 共用同一套 13 分类枚举
  styles: string[];        // ["UI"]
  scenes: string[];        // ["Tech","Social"]
  tags: string[];          // 来自 tagLabels 的 24 枚举，如 ["UI","Dashboard","Screenshot"]
  useWhen: LocalizedText;  // 适用时机说明
  guidance: { en: string[]; zh: string[] };  // 使用要点（每语言 2 条左右）
  pitfalls: { en: string[]; zh: string[] };  // 防坑清单
  exampleCases: number[];  // [17,2,4] —— 用 Case.id 弱关联真实案例（前端按 id 查表展示）
}
```

注意：模板的**可复制 Prompt 正文不在 JSON 中**，而在 `docs/templates.md`（每套含中文常规模板、面向 Agent 的 JSON 进阶模板、专项截图模板三类代码块）。前端"打开模板"按钮链接到 `repository/blob/main/templateDocument#anchor` 拼接的地址。

---

## 3. 运行时用户资产（Supabase Postgres，12 张表）

所有表开 RLS，用户只能读写自己 `auth.uid()` 的行；计费函数仅 `service_role` 可执行。

### 3.1 用户与账户

```sql
-- profiles（auth.users 的 1:1 扩展）
id uuid PK → auth.users(id) on delete cascade
email text not null
full_name text
avatar_url text
role text not null default 'user' check in ('user','super_admin')
credit_balance integer not null default 0 check (>=0)
free_generations_used integer not null default 0 check (>=0)
stripe_customer_id text（唯一稀疏索引）
created_at / updated_at timestamptz（触发器自动维护 updated_at）

-- watcha_accounts（第三方 OAuth 账号绑定，1 用户 1 条）
id uuid PK; user_id uuid → auth.users
watcha_user_id text（唯一）; email/nickname/avatar_url/scope text
access_token_expires_at timestamptz; linked_at/updated_at timestamptz
```

### 3.2 收藏（用户 ↔ 案例）

```sql
-- case_favorites
id uuid PK default gen_random_uuid()
user_id uuid not null → auth.users on delete cascade
case_id integer not null check (case_id > 0)   -- ← Case.id 外键（逻辑外键，指向静态 JSON）
created_at timestamptz not null default now()
unique (user_id, case_id)
-- 索引：(user_id, created_at desc)、(case_id)
```

API 载荷（`api/favorites.js`，camelCase 化）：`{ id, caseId, createdAt }`；
写入前用 `data/cases.json` 的 id 集合校验 caseId 合法性。

### 3.3 生图计费（预留-完成-回滚三段式）

```sql
-- generation_reservations（一次"生成测试"）
id uuid PK; user_id uuid → auth.users
case_id integer not null          -- 触发生图的案例 id
prompt text not null              -- 用户编辑后的 Prompt（可脱离原案例）
status text check in ('pending','succeeded','failed') default 'pending'
used_free_generation boolean default false
credit_amount integer default 0 check (>=0)
usage_source text not null default 'legacy'
generation_cost integer not null default 1 check (>=0)
error_code text
created_at / completed_at timestamptz

-- credit_transactions（积分流水，双向记账）
id uuid PK; user_id uuid → auth.users
amount integer not null                       -- 消耗为负、充值/退款为正
type text check in ('grant','purchase','membership_grant','generation','refund','adjustment')
source text                                   -- 如 'case_generation_test' / 'generation_failed'
reference_id uuid                             -- 指向 reservation 或订单
metadata jsonb not null default '{}'          -- 如 {"caseId":529}
created_at timestamptz
```

核心函数（`security definer`，仅 service_role）：
`reserve_generation_usage(user_id, case_id, prompt)` —— 先免费用 1 次，再扣积分，都不够抛 `CREDITS_REQUIRED`；
`complete_generation_reservation(id)` 置 succeeded；`release_generation_reservation(id, error_code)` 失败时全额回滚并写 refund 流水。

### 3.4 会员与电商

```sql
-- membership_plans（订阅 SKU）
id text PK; name_en/name_zh/description_en/description_zh text
monthly_credits/amount_cents integer; currency text default 'usd'
interval text check in ('month','year'); active boolean; sort_order integer
metadata jsonb; created_at/updated_at

-- credit_packs（积分包 SKU，字段同上，无 interval/monthly_credits，多 credits integer >0）

-- user_memberships（1 用户 1 条）
id uuid PK; user_id uuid; plan_id text → membership_plans(id)
status check in ('inactive','trialing','active','past_due','canceled','unpaid')
stripe_customer_id/stripe_subscription_id text（唯一）
current_period_start/current_period_end timestamptz
cancel_at_period_end boolean; monthly_credits_granted_at timestamptz

-- payment_orders（支付订单）
id uuid PK; user_id uuid
product_type check in ('credit_pack','membership'); product_id text
status check in ('created','checkout_created','completed','failed','canceled')
stripe_session_id/stripe_customer_id/stripe_subscription_id text
amount_cents/currency/credits; metadata jsonb; completed_at/created_at/updated_at
```

### 3.5 支付回调与付费社群

```sql
-- alipay_notify_events / community_alipay_notify_events（幂等事件表，结构相同）
id bigint identity PK; order_id uuid → payment_orders/community_orders
notify_id text unique; trade_no text; trade_status text
payload jsonb; created_at
-- 唯一索引 (order_id, trade_no, trade_status, notify_id) 保证幂等

-- community_orders（990 分 CNY 付费群长期资格）
status check in ('PENDING','PAID','CLOSED','REFUNDED','REVOKED')
amount_cents integer check (=990); currency check (='CNY'); subject text
terms_version text; alipay_app_id/alipay_seller_id/alipay_trade_no/refund_request_no 等

-- community_group_qr_assets（群二维码版本化资产，bytea 存图！唯一例外）
id uuid PK; media_type check in ('image/png','image/jpeg','image/webp')
qr_bytes bytea not null check (size 1B..2MB)   -- 唯一存二进制图片的字段
is_current boolean（全表仅一行可 true）；uploaded_by uuid；created_at/retired_at
```

---

## 4. 前端本地存储（localStorage）

```typescript
// key: "gpt-image-2-generated-tests:v1"，按 caseId 索引，最多 12 条，超限对半淘汰
type GeneratedTestsStore = Record<string /* caseId */, {
  image: string;    // 生成的图片
  prompt: string;   // 本次实际使用的（可编辑后）Prompt
  savedAt: string;  // ISO 时间戳，排序键
}>;

// key: "language" —— "zh" | "en"
```

---

## 5. 结构关系图

```
docs/gallery-*.md ──解析──▶ Case.id ──┬──▶ case_favorites.case_id（收藏）
docs/gallery.md（分类映射）            ├──▶ generation_reservations.case_id（生图计费）
                                      └──▶ Template.exampleCases[]（模板示例，弱关联）
style-library.json
  ├─ categories[].value ═══ Case.category（同一套 13 分类枚举）
  ├─ styles/scenes[].value ═══ Case.styles/scenes（keywords 反向自动生成它们）
  ├─ categories[].templateAnchor ══▶ docs/templates.md 锚点（模板 Prompt 正文）
  └─ templates[] ──generate-style-skill──▶ Agent Skill（npm: gpt-image-2-style-library）
```

---

## 6. 设计要点（可直接复用的结论）

1. **文档即数据库**：图片资产唯一事实来源是 Markdown 文档，JSON 是编译产物——贡献者只改文档，结构化数据零手工维护；
2. **图片不入库**：除管理后台的群二维码（bytea，≤2MB，版本化单现行）外，一切图片都是静态文件 + 路径字符串；
3. **Prompt 双份**（完整 + 220 字预览）避免列表页渲染长文；
4. **三维正交标签** category × styles × scenes，且后两者是**关键词自动推断**而非人工标注——`LibraryTerm.keywords` 是"标注器"和"搜索器"共用的词表；
5. **双语是字段级 `{en,zh}`**，切语言零冗余；
6. **双重溯源**：`sourceUrl`（尊重原作者版权）+ `githubUrl/anchor`（数据与文档互锚）；模板与案例用 `exampleCases: number[]` 弱关联而非嵌套；
7. **计费三段式**（reserve → complete/release）+ 双向流水表，保证生图失败可全额回滚；
8. **回调幂等**靠唯一索引 `(order_id, trade_no, trade_status, notify_id)`。
