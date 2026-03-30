from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import JsonOutputParser

from ..graphs.states import ChapterState
from ..llm_factory import get_llm
from ...config import settings

REVIEW_PROMPT = """你是一位资深小说编辑，负责审查章节质量与一致性。

## 世界观设定
{world_rules}

## 出场角色
{characters}

## 前情摘要
{previous_summaries}

## 本章大纲
{chapter_plan}

## 本章正文
{generated_text}

请从以下维度审查本章内容：
1. **角色一致性**：角色行为、语气是否符合人物设定
2. **情节连贯性**：与前文是否衔接自然，有无逻辑矛盾
3. **大纲符合度**：正文是否覆盖了大纲中的关键情节点
4. **文笔质量**：是否存在重复啰嗦、描写空洞等问题

以 JSON 格式输出：
{{
    "passed": true/false,
    "score": 1-10,
    "issues": ["问题1", "问题2", ...],
    "suggestions": ["建议1", "建议2", ...]
}}

如果整体质量可接受（score >= 7 且无严重逻辑问题），passed 为 true。
"""


async def review_chapter_node(state: ChapterState) -> dict:
    """审稿 Agent：对生成的章节进行一致性与质量审查。"""
    # 优先级：请求参数 > 环境变量节点配置 > 全局 LLM_PROVIDER
    provider = (
        state.get("options", {}).get("review_provider")
        or settings.REVIEW_PROVIDER
        or None
    )
    api_keys = state.get("options", {}).get("api_keys", {})
    llm = get_llm(temperature=0.3, provider=provider, api_keys_override=api_keys)
    prompt = PromptTemplate.from_template(REVIEW_PROMPT)
    chain = prompt | llm | JsonOutputParser()

    try:
        res = await chain.ainvoke({
            "world_rules": state.get("world_rules") or "（无世界观设定）",
            "characters": state.get("characters") or "（无角色档案）",
            "previous_summaries": state.get("previous_summaries") or "（无前情摘要）",
            "chapter_plan": state.get("chapter_plan") or "（无大纲）",
            "generated_text": state.get("generated_text") or "（无正文）",
        })
        passed = res.get("passed", True)
        issues = res.get("issues", [])
        score = res.get("score", 0)
        suggestions = res.get("suggestions", [])
    except Exception as e:
        # 审稿失败不阻塞流程，视为通过
        passed = True
        issues = [f"审稿节点异常: {str(e)}"]
        score = 0
        suggestions = []

    return {
        "review_passed": passed,
        "issues": issues,
        "steps_log": state.get("steps_log", []) + [{
            "node": "review_chapter",
            "output": f"Score: {score}, Passed: {passed}",
            "issues": issues,
            "suggestions": suggestions,
        }],
    }
