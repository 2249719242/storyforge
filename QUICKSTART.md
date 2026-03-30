# StoryForge Lite — 快速启动指南

## 环境要求

| 工具 | 最低版本 | 说明 |
|------|----------|------|
| Python | 3.10+ | 后端运行环境 |
| Node.js | 18+ | 前端构建环境 |
| pnpm | 8+ | 前端包管理器 |

> 安装 pnpm：`npm install -g pnpm`

---

## 第一步：配置后端环境

```bash
cd backend
```

### 1.1 创建 Python 虚拟环境

```bash
python -m venv venv
```

激活虚拟环境：

- **Windows (CMD)**：`venv\Scripts\activate`
- **Windows (PowerShell)**：`venv\Scripts\Activate.ps1`
- **macOS / Linux**：`source venv/bin/activate`

### 1.2 安装依赖

```bash
pip install -r requirements.txt
```

### 1.3 配置环境变量

在 `backend/` 目录下创建 `.env` 文件：

```bash
# 复制示例配置（如有）或手动创建
```

`.env` 文件内容如下，根据实际情况填写：

```dotenv
# LLM 提供商：deepseek（默认）或 ollama
LLM_PROVIDER=deepseek

# DeepSeek API Key（使用 DeepSeek 时必填）
DEEPSEEK_API_KEY=your_deepseek_api_key_here

# Ollama 配置（使用本地模型时填写）
# OLLAMA_BASE_URL=http://localhost:11434
# OLLAMA_MODEL=qwen2.5:7b

# 数据库路径（默认使用 SQLite，无需修改）
DATABASE_URL=sqlite+aiosqlite:///data/storyforge.db

# JWT 密钥（生产环境请修改为随机字符串）
SECRET_KEY=your-secret-key-change-in-production
```

### 1.4 启动后端服务

```bash
# 确保在 backend/ 目录下，虚拟环境已激活
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

后端启动成功后访问：
- API 文档（Swagger）：http://localhost:8000/docs
- 健康检查：http://localhost:8000/health

---

## 第二步：配置前端环境

新开一个终端：

```bash
cd frontend
```

### 2.1 安装依赖

```bash
pnpm install
```

### 2.2 启动开发服务器

```bash
pnpm dev
```

前端启动成功后访问：http://localhost:5173

---

## 一键启动（Windows）

在项目根目录创建 `start.bat`，内容如下：

```bat
@echo off
start cmd /k "cd backend && venv\Scripts\activate && uvicorn app.main:app --reload"
start cmd /k "cd frontend && pnpm dev"
```

---

## LLM 提供商选择

### 方案 A：DeepSeek（推荐，云端）

1. 前往 [DeepSeek 官网](https://platform.deepseek.com/) 获取 API Key
2. 在 `.env` 中设置：
   ```dotenv
   LLM_PROVIDER=deepseek
   DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxx
   ```

### 方案 B：Ollama（本地运行，无需 API Key）

1. 安装 [Ollama](https://ollama.ai/)
2. 拉取模型：
   ```bash
   ollama pull qwen2.5:7b
   ```
3. 在 `.env` 中设置：
   ```dotenv
   LLM_PROVIDER=ollama
   OLLAMA_BASE_URL=http://localhost:11434
   OLLAMA_MODEL=qwen2.5:7b
   ```

---

## 验证启动

| 检查项 | 地址 | 期望结果 |
|--------|------|----------|
| 后端健康检查 | http://localhost:8000/health | `{"status": "ok"}` |
| API 交互文档 | http://localhost:8000/docs | Swagger UI 页面 |
| 前端应用 | http://localhost:5173 | React 应用页面 |

---

## 常见问题

### `ModuleNotFoundError`
确认虚拟环境已激活，且在 `backend/` 目录下执行命令。

### 端口占用
- 后端默认端口 `8000`，修改：`uvicorn app.main:app --port 8001`
- 前端默认端口 `5173`，修改：在 `frontend/vite.config.ts` 中配置 `server.port`

### ChromaDB 连接失败
ChromaDB 默认以内嵌模式运行，无需单独启动服务。如使用远程模式，确认 `CHROMA_HOST` 和 `CHROMA_PORT` 配置正确。

### `DEEPSEEK_API_KEY` 未配置
若未配置 API Key，Agent 相关功能将报错。请先获取并填写 Key，或切换到 Ollama 本地模式。

### Windows PowerShell 执行策略报错
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```
