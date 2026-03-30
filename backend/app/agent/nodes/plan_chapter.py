from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from ..graphs.states import ChapterState
from ..llm_factory import get_llm
from ...config import settings

CHAPTER_PLAN_PROMPT = """你是一位资深网络小说作家和故事架构师。

## 世界观与总纲
{world_rules}
总纲: {main_outline}
本卷大纲: {volume_outline}

## 出场角色
{characters}

## 前情回顾
{previous_summaries}

## 与本章相关的历史事件
{relevant_events}

## 本章目标
{chapter_goal}

请为本章设计详细结构，包含：
1. 开场：承接上章
2. 发展：推进主线
3. 冲突升级：矛盾加剧
4. 高潮：最精彩场景
5. 收尾/悬念：为下章埋伏笔

要求：在规划时充分参考【总纲】与【本卷大纲】的长期情节目标，使单章情节紧扣主线发展。
以标准的 JSON 格式输出，包含 key: "plan" (对应大纲文本)。尽量详细说明每个部分的发生。
"""

async def plan_chapter_node(state: ChapterState) -> dict:
    # 优先级：请求参数 > 环境变量节点配置 > 全局 LLM_PROVIDER
    provider = (
        state.get("options", {}).get("plan_provider")
        or settings.PLAN_PROVIDER
        or None
    )
    api_keys = state.get("options", {}).get("api_keys", {})
    llm = get_llm(temperature=0.7, provider=provider, api_keys_override=api_keys)
    prompt = PromptTemplate.from_template(CHAPTER_PLAN_PROMPT)
    chain = prompt | llm | JsonOutputParser()
    
    try:
        res = await chain.ainvoke({
            "world_rules": state["world_rules"],
            "main_outline": state.get("main_outline") or "（无总纲）",
            "volume_outline": state.get("volume_outline") or "（无卷大纲）",
            "characters": state["characters"],
            "previous_summaries": state["previous_summaries"],
            "relevant_events": state["relevant_events"],
            "chapter_goal": state["chapter_goal"]
        })
        plan_text = res.get("plan", str(res))
    except Exception as e:
        plan_text = f"规划生成失败: {str(e)}"

    return {
        "chapter_plan": plan_text,
        "steps_log": state.get("steps_log", []) + [{
            "node": "plan_chapter",
            "output": "Plan generated."
        }]
    }
