from langchain_core.prompts import PromptTemplate
from ..graphs.states import ChapterState
from ..llm_factory import get_llm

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

async def write_chapter_node(state: ChapterState) -> dict:
    llm = get_llm(temperature=0.85)
    prompt = PromptTemplate.from_template(WRITE_CHAPTER_PROMPT)
    chain = prompt | llm

    full_text = ""
    try:
        async for chunk in chain.astream({
            "world_rules": state.get("world_rules") or "（无世界观设定）",
            "characters": state.get("characters") or "（无角色档案）",
            "previous_summaries": state.get("previous_summaries") or "（无前情摘要）",
            "chapter_plan": state.get("chapter_plan") or "（无大纲）",
            "chapter_goal": state["chapter_goal"],
        }):
            full_text += chunk.content
    except Exception as e:
        full_text = f"章节正文生成失败：{e}"

    return {
        "generated_text": full_text,
        "steps_log": state.get("steps_log", []) + [{
            "node": "write_chapter",
            "output": f"Generated {len(full_text)} chars.",
        }],
    }
