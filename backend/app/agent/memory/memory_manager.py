import chromadb
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import json
from .token_budget import TokenBudget
from ...models.character import Character
from ...models.project import WorldRule
from ...models.chapter import Chapter

class MemoryManager:
    def __init__(self, db_session: AsyncSession, chroma_client: chromadb.ClientAPI = None):
        self.db = db_session
        if chroma_client is not None:
            self.chroma = chroma_client
        else:
            try:
                self.chroma = chromadb.HttpClient(host="localhost", port=8100)
                self.chroma.heartbeat()  # test connection
            except Exception:
                self.chroma = chromadb.EphemeralClient()
        self.collection = self.chroma.get_or_create_collection("story_events")

    async def _get_characters(self, project_id: str):
        res = await self.db.execute(select(Character).where(Character.project_id == project_id))
        return [c.profile_json for c in res.scalars().all()]

    async def _get_world_rules(self, project_id: str):
        res = await self.db.execute(select(WorldRule).where(WorldRule.project_id == project_id))
        return [r.rule_text for r in res.scalars().all()]

    async def _get_recent_summaries(self, project_id: str, n: int = 5):
        res = await self.db.execute(
            select(Chapter)
            .where(Chapter.project_id == project_id)
            .where(Chapter.summary.isnot(None))
            .order_by(Chapter.volume_idx.desc(), Chapter.chapter_idx.desc())
            .limit(n)
        )
        return [c.summary for c in res.scalars().all()][::-1]

    async def build_working_memory(
        self, project_id: str, chapter_id: str, chapter_goal: str, max_tokens: int = 6000
    ) -> dict:
        char_profiles = await self._get_characters(project_id)
        rules = await self._get_world_rules(project_id)
        recent_summaries = await self._get_recent_summaries(project_id)

        try:
            relevant_docs = self.collection.query(
                query_texts=[chapter_goal],
                where={"project_id": project_id},
                n_results=10
            )
            relevant_events = "\n".join(relevant_docs["documents"][0]) if relevant_docs["documents"] else "无特别相关的历史事件。"
        except Exception as e:
            relevant_events = "向量检索失败: " + str(e)

        budget = TokenBudget(max_tokens)
        budget.allocate("characters", "\n---\n".join(char_profiles), priority=1)
        budget.allocate("world_rules", "\n- ".join(rules), priority=2)
        budget.allocate("chapter_goal", chapter_goal, priority=1)
        budget.allocate("recent_summaries", "\n---\n".join(recent_summaries), priority=3)
        budget.allocate("relevant_events", relevant_events, priority=4)

        return budget.build()
