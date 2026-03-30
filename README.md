# StoryForge Lite

基于 AI Agent 的智能小说创作辅助框架，提供章节规划、角色管理与故事记忆功能。

---

## 目录

- [项目概述](#项目概述)
- [功能说明](#功能说明)
- [技术架构](#技术架构)
- [项目结构](#项目结构)
- [核心功能](#核心功能)
- [数据库设计](#数据库设计)
- [API 文档](#api-文档)
- [Agent 工作流](#agent-工作流)
- [配置说明](#配置说明)
- [快速启动](#快速启动)
- [开发指南](#开发指南)

---

## 项目概述

StoryForge Lite 是一个面向小说创作者的 AI 辅助工具，核心能力包括：

- **智能章节规划**：基于已有角色、世界观和剧情上下文，使用 AI 自动生成章节提纲
- **故事记忆管理**：利用向量数据库检索相关剧情片段，保持长篇故事的一致性
- **Token 预算控制**：优先级机制自动裁剪上下文，在 LLM 上下文窗口限制内最大化关键信息
- **实时流式输出**：通过 Server-Sent Events (SSE) 将 Agent 执行进度实时推送至前端
- **多 LLM Provider 支持**：开箱支持 DeepSeek、Kimi、Qwen、MiniMax、OpenRouter（云端）与 Ollama、LM Studio（本地），可无缝切换
- **节点级 Provider 分配**：规划、写作、审稿节点可各自使用不同 LLM，充分利用不同模型的优势
- **多 Agent 协作写作**：内置审稿 Agent，自动对生成章节进行一致性审查，未通过时自动带反馈重写

---

## 功能说明

### 项目管理

打开首页（`http://localhost:5173`）即可看到所有小说项目。

- 点击 **「+ 新建项目」** 填写书名、体裁、简介，创建一部新小说
- 点击项目卡片进入该项目的工作台
- 卡片右上角小圆点表示项目状态（绿色 = 进行中，黄色 = 草稿）

---

### 章节编辑

进入项目后默认显示**章节**标签页，界面分为左右两栏：

| 区域 | 说明 |
|------|------|
| 左侧列表 | 所有章节，点击切换，显示章节字数 |
| 右侧编辑区 | 全屏正文编辑，顶部可修改标题 |

**操作说明：**

- 点击 **「+ 新增」** 自动创建下一章（标题默认为"第N章"）
- 在右侧文本区直接输入正文，支持中文长文写作
- 按 **`Ctrl + S`** 或点击「保存」按钮保存内容
- 点击 **「预览」** 切换为阅读视图（等宽字体、双倍行距）
- 右上角实时显示当前章节字数

---

### 角色管理

切换到**角色**标签页，管理所有出场角色：

- 点击 **「+ 新增」** 输入角色名创建角色卡
- 点击左侧角色名查看详情，包含四个标准字段：

  | 字段 | 内容示例 |
  |------|----------|
  | 简介 | 一句话定位，如"反派头目，心机深沉" |
  | 性格 | 冷静、多疑、对弱者仁慈 |
  | 背景 | 出身、过往经历、势力归属 |
  | 外貌 | 身高、发色、标志性特征 |

- 点击 **「编辑」** 修改任意字段后保存
- AI 生成时会自动读取角色卡作为上下文，保持人物一致性
- 点击 **「删除」** 永久删除角色（操作前会弹出确认提示）

---

### AI 章节生成

切换到 **「AI 生成」** 标签页：

1. **选择目标章节** — 从下拉列表选择要生成/续写的章节
2. **填写本章目标** — 用自然语言描述本章剧情走向，例如：
   > 主角在废墟中发现了一本古籍，意外触发封印，引来了沉眠千年的守护者。双方经过一番交流，守护者决定暂时信任主角。
3. 点击 **「开始生成」** — AI 开始工作，底部实时显示执行日志
4. 生成结束后「生成内容」区域展示完整文本，点击 **「复制」** 可粘贴到章节编辑器

**AI 上下文来源（自动注入，无需手动操作）：**

- 所有角色的档案信息
- 世界观规则（通过 API 配置）
- 最近 5 章的摘要
- 向量检索到的相关历史剧情片段

> 注意：AI 生成功能需要至少配置一个可用的 LLM provider（在 `.env` 中填写对应 API Key，或启动本地 Ollama / LM Studio 服务）。可通过 `GET /api/v1/agent/providers` 查看当前可用的 provider 列表。

---

## 技术架构

### 前端

| 技术 | 版本 | 用途 |
|------|------|------|
| React | 19.x | UI 框架 |
| Vite | 8.x | 构建工具与开发服务器 |
| TypeScript | 5.9.x | 静态类型检查 |
| TailwindCSS | 4.x | 原子化样式框架 |
| Zustand | 5.x | 轻量全局状态管理 |
| TanStack Query | 5.x | 服务端状态管理与数据缓存 |
| React Router | 7.x | 客户端路由 |
| Recharts | 3.x | 数据可视化图表 |
| Axios | 1.x | HTTP 请求客户端 |
| React Markdown | 10.x | Markdown 渲染 |
| Lucide React | 1.x | 图标库 |

### 后端

| 技术 | 版本 | 用途 |
|------|------|------|
| FastAPI | 0.115.x | 异步 Web 框架 |
| Uvicorn | 0.30.x | ASGI 服务器 |
| SQLAlchemy | 2.0.x | 异步 ORM |
| aiosqlite | 0.20.x | SQLite 异步驱动 |
| Alembic | 1.13.x | 数据库迁移管理 |
| Pydantic | 2.7.x | 数据验证与序列化 |
| LangChain | 0.3.x | LLM 集成框架 |
| LangGraph | 0.2.x | Agent 有向图执行引擎 |
| ChromaDB | 0.5.x | 向量数据库（语义检索） |
| tiktoken | 0.7.x | Token 计数 |
| sse-starlette | 2.0.x | Server-Sent Events 支持 |

---

## 项目结构

```
StoryForge-Lite/
├── backend/                          # Python 后端
│   ├── app/
│   │   ├── main.py                   # FastAPI 应用入口，CORS 配置
│   │   ├── config.py                 # 环境变量与全局配置（Pydantic Settings）
│   │   ├── database.py               # 异步数据库引擎与 Session 工厂
│   │   │
│   │   ├── api/v1/                   # REST API 路由层
│   │   │   ├── router.py             # 路由聚合注册
│   │   │   ├── agent.py              # Agent 生成与 SSE 流式端点
│   │   │   ├── projects.py           # 项目 CRUD
│   │   │   ├── chapters.py           # 章节 CRUD
│   │   │   └── characters.py         # 角色 CRUD
│   │   │
│   │   ├── models/                   # SQLAlchemy ORM 数据模型
│   │   │   ├── user.py               # 用户模型
│   │   │   ├── project.py            # 项目、世界规则模型
│   │   │   ├── chapter.py            # 章节、章节事件模型
│   │   │   ├── character.py          # 角色模型
│   │   │   └── agent_run.py          # Agent 执行记录、步骤、评估模型
│   │   │
│   │   ├── schemas/                  # Pydantic 请求/响应 Schema
│   │   │   ├── agent.py
│   │   │   ├── project.py
│   │   │   ├── chapter.py
│   │   │   └── character.py
│   │   │
│   │   └── agent/                    # AI Agent 核心逻辑
│   │       ├── llm_factory.py        # LLM Provider Registry（多 Provider 支持）
│   │       ├── graphs/
│   │       │   └── states.py         # LangGraph ChapterState TypedDict 定义
│   │       ├── nodes/
│   │       │   ├── retrieve_memory.py # 记忆检索节点
│   │       │   ├── plan_chapter.py    # 章节规划节点
│   │       │   └── review_chapter.py  # 审稿 Agent 节点（多 Agent 协作）
│   │       └── memory/
│   │           ├── memory_manager.py  # 故事上下文加载与管理
│   │           └── token_budget.py    # Token 预算分配与裁剪
│   │
│   ├── data/                         # SQLite 数据库文件目录（自动创建）
│   ├── requirements.txt              # Python 依赖列表
│   └── .env                          # 环境变量配置（不提交到版本控制）
│
├── frontend/                         # React 前端
│   ├── src/
│   │   ├── main.tsx                  # React 应用入口
│   │   ├── App.tsx                   # 根组件
│   │   └── lib/
│   │       └── utils.ts              # 工具函数
│   ├── public/                       # 静态资源
│   ├── package.json                  # Node 依赖与脚本
│   ├── vite.config.ts                # Vite 构建配置
│   └── tsconfig.json                 # TypeScript 配置
│
├── QUICKSTART.md                     # 快速启动指南
└── README.md                         # 项目说明文档（本文件）
```

---

## 核心功能

### 项目管理

- 创建、查询小说项目，存储标题、体裁、简介、状态等元数据
- 每个项目独立管理世界规则、角色和章节

### 角色管理

- 创建角色卡，以 JSON 格式灵活存储角色属性（姓名、性格、背景等）
- 支持完整 CRUD 操作，角色档案供 Agent 读取作为上下文

### 章节管理

- 创建与编辑章节，支持 Markdown 格式内容
- 记录卷号、章节号、标题、状态（草稿/已发布）
- 自动统计字数，可附加章节摘要供 Agent 参考
- 支持章节事件（Chapter Events）记录剧情节点

### 世界观管理

- 以分类形式定义世界规则（地理、历史、魔法体系等）
- 规则文本注入 Agent 上下文，确保 AI 生成内容符合世界观设定

### AI Agent 章节生成

完整的生成流程（多 Agent 协作管道）：

```
用户请求（可指定各节点 provider）
   ↓
创建 AgentRun 记录
   ↓
retrieve_memory_node（检索记忆）
   ├── 加载角色档案
   ├── 加载世界规则
   ├── 加载近5章摘要
   └── 向量检索相关剧情片段
   ↓
plan_chapter_node（规划章节）← 可用独立 provider（如 DeepSeek）
   └── 基于上下文生成章节提纲
   ↓
write_chapter（撰写正文，流式输出）← 可用独立 provider（如 Kimi）
   └── 根据大纲生成 2000~4000 字章节
   ↓
review_chapter_node（审稿 Agent）← 可用独立 provider（如 Qwen）
   ├── 角色一致性检查
   ├── 情节连贯性检查
   ├── 大纲符合度检查
   └── 文笔质量评估
   ↓
条件分支：审稿通过？
   ├── 是 → 输出完成
   └── 否 → 携带审稿反馈重写（最多 1 次）→ 输出完成
   ↓
SSE 实时推送进度至前端
```

> 可通过 `options.skip_review = true` 跳过审稿节点。

### Token 预算管理

内置优先级裁剪机制，确保上下文不超出 LLM 限制：

| 优先级 | 内容类型 | 说明 |
|--------|----------|------|
| 1（最高）| 系统提示、当前章节目标 | 始终保留 |
| 2 | 角色档案 | 核心信息，优先保留 |
| 3 | 世界规则 | 重要背景，尽量保留 |
| 4（最低）| 历史章节摘要、检索片段 | 超出预算时优先裁剪 |

### 实时流式输出

使用 Server-Sent Events (SSE) 协议推送 Agent 执行事件：

| 事件类型 | 说明 |
|----------|------|
| `node_start` | 节点开始执行（含 `node` 名称和 `label` 描述） |
| `node_done` | 节点执行完成（review 节点含 `passed` 和 `issues`） |
| `text_chunk` | 生成文本片段 |
| `run_complete` | Agent 执行完成（`status`: success / error） |

---

## 数据库设计

默认使用 SQLite，数据库文件位于 `backend/data/storyforge.db`。

### 数据表

| 表名 | 说明 | 主要字段 |
|------|------|----------|
| `users` | 用户账户 | id, username, email, password_hash |
| `projects` | 小说项目 | id, user_id, title, genre, description, status, config_json |
| `world_rules` | 世界观规则 | id, project_id, category, rule_text |
| `characters` | 角色档案 | id, project_id, name, profile_json |
| `chapters` | 章节内容 | id, project_id, volume_idx, chapter_idx, title, status, content_md, summary, word_count |
| `chapter_events` | 章节事件 | id, chapter_id, event_type, content, metadata_json |
| `agent_runs` | Agent 执行记录 | id, project_id, chapter_id, run_type, status, tokens_used, cost_usd |
| `agent_steps` | Agent 步骤记录 | id, run_id, step_order, node_name, tokens_used, duration_ms |
| `evaluations` | 生成质量评估 | id, run_id, eval_type, score, details |

所有主键使用 UUID，支持未来分布式扩展。

---

## API 文档

完整交互式文档：http://localhost:8000/docs

### 项目管理

| 方法 | 端点 | 说明 |
|------|------|------|
| GET | `/api/v1/projects` | 获取项目列表 |
| POST | `/api/v1/projects` | 创建新项目 |
| GET | `/api/v1/projects/{project_id}` | 获取项目详情 |

### 章节管理

| 方法 | 端点 | 说明 |
|------|------|------|
| GET | `/api/v1/chapters/project/{project_id}` | 获取项目章节列表 |
| POST | `/api/v1/chapters` | 创建章节 |
| PUT | `/api/v1/chapters/{chapter_id}` | 更新章节内容 |

### 角色管理

| 方法 | 端点 | 说明 |
|------|------|------|
| GET | `/api/v1/characters/project/{project_id}` | 获取项目角色列表 |
| POST | `/api/v1/characters` | 创建角色 |
| PUT | `/api/v1/characters/{character_id}` | 更新角色 |
| DELETE | `/api/v1/characters/{character_id}` | 删除角色 |

### Agent 相关

| 方法 | 端点 | 说明 |
|------|------|------|
| POST | `/api/v1/agent/chapter/generate` | 启动章节生成，返回 `run_id` |
| GET | `/api/v1/agent/stream/{run_id}` | SSE 订阅 Agent 实时进度 |
| GET | `/api/v1/agent/providers` | 获取已配置的可用 LLM provider 列表 |

#### 章节生成请求示例

```json
POST /api/v1/agent/chapter/generate
{
    "project_id": "uuid",
    "chapter_id": "uuid",
    "chapter_goal": "主角在废墟中发现古籍，触发封印",
    "options": {
        "plan_provider": "deepseek",
        "write_provider": "kimi",
        "review_provider": "qwen",
        "skip_review": false
    }
}
```

`options` 中的 provider 字段均为可选，不传则按 **环境变量节点配置 > 全局 LLM_PROVIDER** 的优先级自动选择。

#### Provider 列表响应示例

```json
GET /api/v1/agent/providers
{
    "providers": [
        {"name": "ollama", "label": "Ollama (本地)", "model": "qwen35-35b-Q5:latest", "local": true},
        {"name": "deepseek", "label": "DeepSeek", "model": "deepseek-chat", "local": false}
    ],
    "default": "ollama",
    "node_config": {
        "plan_provider": "ollama",
        "write_provider": "ollama",
        "review_provider": "ollama"
    }
}
```

### 其他

| 方法 | 端点 | 说明 |
|------|------|------|
| GET | `/health` | 服务健康检查 |

---

## Agent 工作流

### LangGraph 状态（ChapterState）

```python
class ChapterState(TypedDict):
    project_id: str
    chapter_id: str
    chapter_goal: str          # 本章创作目标
    character_profiles: list   # 角色档案列表
    world_rules: list          # 世界规则列表
    recent_summaries: list     # 近期章节摘要
    relevant_events: list      # 向量检索到的相关事件
    token_budget: dict         # 各优先级 Token 预算
    chapter_plan: str          # 规划节点输出的提纲
    generated_text: str        # 最终生成的章节内容
    chapter_summary: str       # 章节摘要（用于后续记忆）
```

### 扩展新节点

在 `backend/app/agent/nodes/` 下新建节点文件，继承状态并返回更新后的 `ChapterState`，然后在图定义中注册即可。

---

## 配置说明

所有配置通过 `backend/.env` 文件管理，对应 `backend/app/config.py` 中的 `Settings` 类。

### 全局配置

| 配置项 | 默认值 | 说明 |
|--------|--------|------|
| `LLM_PROVIDER` | `deepseek` | 全局默认 LLM 提供商 |
| `DATABASE_URL` | `sqlite+aiosqlite:///data/storyforge.db` | 数据库连接字符串 |
| `CHROMA_HOST` | `localhost` | ChromaDB 主机 |
| `CHROMA_PORT` | `8100` | ChromaDB 端口 |
| `SECRET_KEY` | `super-secret-key-change-me` | JWT 签名密钥（生产环境必须修改） |
| `EMBEDDING_MODEL` | `text-embedding-3-small` | 向量嵌入模型 |

### 节点级 Provider 配置

可为不同的 Agent 节点指定独立的 LLM provider，为空则使用全局 `LLM_PROVIDER`：

| 配置项 | 默认值 | 说明 |
|--------|--------|------|
| `PLAN_PROVIDER` | 空 | 章节规划节点使用的 provider |
| `WRITE_PROVIDER` | 空 | 章节写作节点使用的 provider |
| `REVIEW_PROVIDER` | 空 | 审稿节点使用的 provider |

Provider 优先级：**请求参数** (`options.plan_provider` 等) > **环境变量节点配置** > **全局 `LLM_PROVIDER`**

### LLM Provider 配置

支持 7 种 LLM 提供商，均通过 `.env` 配置。云端 provider 需要填写 API Key 才会出现在可用列表中。

| Provider | 配置前缀 | 类型 | API Key | Base URL | 默认模型 |
|----------|----------|------|---------|----------|----------|
| DeepSeek | `DEEPSEEK_` | 云端 | `DEEPSEEK_API_KEY` | `https://api.deepseek.com/v1` | `deepseek-chat` |
| Kimi (Moonshot) | `KIMI_` | 云端 | `KIMI_API_KEY` | `https://api.moonshot.cn/v1` | `moonshot-v1-8k` |
| Qwen (通义千问) | `QWEN_` | 云端 | `QWEN_API_KEY` | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| MiniMax | `MINIMAX_` | 云端 | `MINIMAX_API_KEY` | `https://api.minimax.chat/v1` | `MiniMax-Text-01` |
| OpenRouter | `OPENROUTER_` | 云端 | `OPENROUTER_API_KEY` | `https://openrouter.ai/api/v1` | `anthropic/claude-3.5-sonnet` |
| Ollama | `OLLAMA_` | 本地 | 无需 | `http://localhost:11434` | `qwen2.5:7b` |
| LM Studio | `LMSTUDIO_` | 本地 | 无需 | `http://localhost:1234/v1` | `default` |

每个 provider 均支持自定义 `BASE_URL` 和 `MODEL`，例如：

```env
KIMI_API_KEY=sk-xxxxxxxxxxxx
KIMI_MODEL=moonshot-v1-32k
```

> 所有云端 provider 均兼容 OpenAI API 协议，底层统一使用 `ChatOpenAI` 适配。

---

## 快速启动

详见 [QUICKSTART.md](QUICKSTART.md)，包含：

- 环境要求与安装步骤
- LLM 提供商配置
- 一键启动脚本
- 常见问题排查

---

## 开发指南

### 后端开发

```bash
cd backend
source venv/bin/activate    # Windows: venv\Scripts\activate

# 热重载启动
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 前端开发

```bash
cd frontend
npm   run dev      # 启动开发服务器（默认 5173 端口）
pnpm build    # 生产构建
pnpm lint     # ESLint 检查
```

### 数据库迁移

项目使用 Alembic 管理数据库版本：

```bash
cd backend
alembic revision --autogenerate -m "描述变更内容"
alembic upgrade head
```

---

## 许可证

MIT License
