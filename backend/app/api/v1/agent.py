import asyncio
import json
import uuid

from fastapi import APIRouter, BackgroundTasks
from sse_starlette.sse import EventSourceResponse
from langchain_core.prompts import PromptTemplate

from ...config import settings
from ...schemas.agent import AgentGenerateRequest, GenerateOutlineRequest, GenerateCharacterRequest, GenerateVolumeOutlineRequest
from ...agent.graphs.states import ChapterState
from ...agent.nodes.retrieve_memory import retrieve_memory_node
from ...agent.nodes.plan_chapter import plan_chapter_node
from ...agent.nodes.review_chapter import review_chapter_node
from ...agent.llm_factory import get_llm, list_available_providers

router = APIRouter(prefix="/agent", tags=["agent"])

# run_id -> asyncio.Queue  (lives for the duration of one generation)
_run_queues: dict[str, asyncio.Queue] = {}

WRITE_CHAPTER_PROMPT = """你是一位资深网络小说作家，文笔细腻，善于场景描写和情感刻画。

## 世界观设定
{world_rules}

## 出场角色
{characters}

## 前情摘要
{previous_summaries}

## 本章大纲
{chapter_plan}

## 本章目标
{chapter_goal}

请严格按照大纲撰写完整的章节正文。要求：
- 直接输出正文，不要写标题、前缀或说明文字
- 情节紧凑，人物对话符合各自性格
- 场景描写生动具体，代入感强
- 字数在2000～4000字之间
"""

REWRITE_WITH_FEEDBACK_PROMPT = """你是一位资深网络小说作家，文笔细腻，善于场景描写和情感刻画。

## 世界观设定
{world_rules}

## 出场角色
{characters}

## 前情摘要
{previous_summaries}

## 本章大纲
{chapter_plan}

## 本章目标
{chapter_goal}

## 审稿反馈（请根据以下问题修改）
{review_issues}

请根据审稿反馈重新撰写完整的章节正文。要求：
- 直接输出正文，不要写标题、前缀或说明文字
- 重点修正审稿中指出的问题
- 情节紧凑，人物对话符合各自性格
- 场景描写生动具体，代入感强
- 字数在2000～4000字之间
"""


async def _write_chapter_streaming(state: ChapterState, queue: asyncio.Queue,
                                   review_issues: str = "") -> str:
    """写作节点：流式生成章节正文，返回完整文本。"""
    # 优先级：请求参数 > 环境变量节点配置 > 全局 LLM_PROVIDER
    write_provider = (
        state.get("options", {}).get("write_provider")
        or settings.WRITE_PROVIDER
        or None
    )
    api_keys = state.get("options", {}).get("api_keys", {})
    llm = get_llm(temperature=0.85, provider=write_provider, api_keys_override=api_keys)

    if review_issues:
        prompt = PromptTemplate.from_template(REWRITE_WITH_FEEDBACK_PROMPT)
    else:
        prompt = PromptTemplate.from_template(WRITE_CHAPTER_PROMPT)

    chain = prompt | llm
    plan_text = state.get("chapter_plan") or ""

    invoke_params = {
        "world_rules": state.get("world_rules") or "（无世界观设定）",
        "characters": state.get("characters") or "（无角色档案）",
        "previous_summaries": state.get("previous_summaries") or "（无前情摘要）",
        "chapter_plan": str(plan_text) if plan_text else "（无大纲）",
        "chapter_goal": state["chapter_goal"],
    }
    if review_issues:
        invoke_params["review_issues"] = review_issues

    full_text = []
    async for chunk in chain.astream(invoke_params):
        text = chunk.content
        if text:
            full_text.append(text)
            await queue.put({
                "event": "text_chunk",
                "data": json.dumps({"content": text}, ensure_ascii=False),
            })

    return "".join(full_text)


async def _run_pipeline(run_id: str, state: ChapterState) -> None:
    queue = _run_queues[run_id]

    async def emit(event: str, data: dict) -> None:
        await queue.put({"event": event, "data": json.dumps(data, ensure_ascii=False)})

    try:
        # ── Node 1: retrieve memory ──────────────────────────────────
        await emit("node_start", {"node": "retrieve_memory", "label": "检索故事记忆"})
        updates = await retrieve_memory_node(state)
        state = {**state, **updates}
        await emit("node_done", {"node": "retrieve_memory"})

        # ── Node 2: plan chapter ─────────────────────────────────────
        await emit("node_start", {"node": "plan_chapter", "label": "规划章节大纲"})
        updates = await plan_chapter_node(state)
        state = {**state, **updates}
        plan_text = state.get("chapter_plan", "")
        await emit("node_done", {"node": "plan_chapter", "plan": str(plan_text)[:500]})

        # ── Node 3: write chapter (streaming) ────────────────────────
        await emit("node_start", {"node": "write_chapter", "label": "撰写章节正文"})
        generated_text = await _write_chapter_streaming(state, queue)
        state = {**state, "generated_text": generated_text}
        await emit("node_done", {"node": "write_chapter"})

        # ── Node 4: review chapter (多 Agent 审稿) ───────────────────
        skip_review = state.get("options", {}).get("skip_review", False)
        if not skip_review:
            await emit("node_start", {"node": "review_chapter", "label": "审稿检查"})
            updates = await review_chapter_node(state)
            state = {**state, **updates}
            review_passed = state.get("review_passed", True)
            issues = state.get("issues", [])
            await emit("node_done", {
                "node": "review_chapter",
                "passed": review_passed,
                "issues": issues,
            })

            # ── 条件重写：审稿未通过且未超过重试次数 ──────────────────
            if not review_passed and state.get("retry_count", 0) < 1:
                state = {**state, "retry_count": state.get("retry_count", 0) + 1}
                review_feedback = "\n".join(f"- {issue}" for issue in issues)
                await emit("node_start", {
                    "node": "rewrite_chapter",
                    "label": "根据审稿反馈重写",
                })
                generated_text = await _write_chapter_streaming(
                    state, queue, review_issues=review_feedback
                )
                state = {**state, "generated_text": generated_text}
                await emit("node_done", {"node": "rewrite_chapter"})

        await emit("run_complete", {"status": "success"})

    except Exception as e:
        await emit("run_complete", {"status": "error", "message": str(e)})
    finally:
        await queue.put(None)  # sentinel: tells the SSE generator to close


@router.post("/chapter/generate")
async def generate_chapter(req: AgentGenerateRequest, background_tasks: BackgroundTasks):
    run_id = str(uuid.uuid4())
    state: ChapterState = {
        "project_id": req.project_id,
        "chapter_id": req.chapter_id,
        "chapter_goal": req.chapter_goal,
        "options": req.options or {},
        "characters": "",
        "world_rules": "",
        "previous_summaries": "",
        "relevant_events": "",
        "chapter_plan": "",
        "generated_text": "",
        "summary_text": "",
        "issues": [],
        "review_passed": True,
        "retry_count": 0,
        "run_id": run_id,
        "tokens_used": 0,
        "steps_log": [],
    }
    _run_queues[run_id] = asyncio.Queue()
    background_tasks.add_task(_run_pipeline, run_id, state)
    return {"run_id": run_id, "status": "started"}


@router.get("/stream/{run_id}")
async def stream_agent(run_id: str):
    async def event_generator():
        queue = _run_queues.get(run_id)
        if queue is None:
            yield {"event": "run_complete", "data": json.dumps({"status": "error", "message": "run_id not found"})}
            return
        while True:
            item = await asyncio.wait_for(queue.get(), timeout=120)
            if item is None:
                break
            yield item
        _run_queues.pop(run_id, None)

    return EventSourceResponse(event_generator())


@router.get("/providers")
async def get_providers():
    """返回已配置的可用 LLM provider 列表。"""
    return {
        "providers": list_available_providers(),
        "default": settings.LLM_PROVIDER,
        "node_config": {
            "plan_provider": settings.PLAN_PROVIDER or settings.LLM_PROVIDER,
            "write_provider": settings.WRITE_PROVIDER or settings.LLM_PROVIDER,
            "review_provider": settings.REVIEW_PROVIDER or settings.LLM_PROVIDER,
        },
    }

@router.post("/outline/generate")
async def generate_outline(req: GenerateOutlineRequest):
    from langchain_core.prompts import PromptTemplate
    from langchain_core.output_parsers import JsonOutputParser
    api_keys = req.options.get("api_keys", {}) if req.options else {}
    llm = get_llm(temperature=0.7, provider=req.provider, api_keys_override=api_keys)
    
    prompt = PromptTemplate.from_template('''你是一位资深小说编辑构建师。请根据以下小说的标题和简介生成一份详尽的大纲。

标题: {title}
简介: {description}

请以 JSON 格式输出，包含 key: "outline" (对应大纲文本内容)。
''')
    chain = prompt | llm | JsonOutputParser()
    try:
        res = await chain.ainvoke({"title": req.title, "description": req.description})
        return {"outline": res.get("outline", str(res))}
    except Exception as e:
        return {"outline": f"生成失败: {str(e)}"}

@router.post("/character/generate")
async def generate_character(req: GenerateCharacterRequest):
    from langchain_core.prompts import PromptTemplate
    from langchain_core.output_parsers import JsonOutputParser
    api_keys = req.options.get("api_keys", {}) if req.options else {}
    llm = get_llm(temperature=0.7, provider=req.provider, api_keys_override=api_keys)
    
    prompt = PromptTemplate.from_template('''你是一位角色设计师。请根据角色名称和基本要求，生成角色的详细设定。

名称: {character_name}
要求/背景: {background_info}

输出必须为标准的 JSON 对象，且仅包含以下 key：
- "description": 一句话简介
- "personality": 性格特征
- "background": 身世背景
- "appearance": 外貌描写
''')
    chain = prompt | llm | JsonOutputParser()
    try:
        res = await chain.ainvoke({
            "character_name": req.character_name,
            "background_info": req.background_info
        })
        return res
    except Exception as e:
        return {"error": str(e)}

@router.post("/volume-outline/generate")
async def generate_volume_outline(req: GenerateVolumeOutlineRequest):
    from langchain_core.prompts import PromptTemplate
    from langchain_core.output_parsers import JsonOutputParser
    api_keys = req.options.get("api_keys", {}) if req.options else {}
    llm = get_llm(temperature=0.7, provider=req.provider, api_keys_override=api_keys)
    
    prompt = PromptTemplate.from_template('''你是一位资深小说编辑构建师。请根据小说的总纲，为特定的分卷生成详细的一卷大纲。

分卷名称: {volume_title}
小说总纲: {global_outline}

请以 JSON 格式输出，包含 key: "outline" (对应该卷大纲文本内容)。
''')
    chain = prompt | llm | JsonOutputParser()
    try:
        res = await chain.ainvoke({"volume_title": req.volume_title, "global_outline": req.global_outline})
        return {"outline": res.get("outline", str(res))}
    except Exception as e:
        return {"outline": f"生成卷大纲失败: {str(e)}"}
