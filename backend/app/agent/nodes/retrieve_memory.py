from sqlalchemy.future import select
import json
from ..graphs.states import ChapterState
from ..memory.memory_manager import MemoryManager
from ...database import AsyncSessionLocal
from ...models.project import Project
from ...models.chapter import Chapter

async def retrieve_memory_node(state: ChapterState) -> dict:
    async with AsyncSessionLocal() as db_session:
        # Load extra context: global outline and volume outline
        proj_res = await db_session.execute(select(Project).where(Project.id == state["project_id"]))
        project = proj_res.scalar_one_or_none()
        main_outline = project.outline if project and getattr(project, 'outline', None) else ""
        
        chap_res = await db_session.execute(select(Chapter).where(Chapter.id == state["chapter_id"]))
        chapter = chap_res.scalar_one_or_none()
        volume_idx = chapter.volume_idx if chapter else 1
        
        volume_outline = ""
        if project and project.config_json:
            try:
                config = json.loads(project.config_json)
                volumes = config.get("volumes", [])
                # Try to find matching volume by volume_idx (assuming volumes array maps to 1-indexed volumes)
                # Or just by array index if volume_idx is 1-based
                if 1 <= volume_idx <= len(volumes):
                    volume_outline = volumes[volume_idx - 1].get("outline", "")
            except:
                pass

        manager = MemoryManager(db_session=db_session)
        memory = await manager.build_working_memory(
            project_id=state["project_id"],
            chapter_id=state["chapter_id"],
            chapter_goal=state["chapter_goal"],
            max_tokens=6000
        )
        
        return {
            "main_outline": main_outline,
            "volume_outline": volume_outline,
            "characters": memory.get("characters", ""),
            "world_rules": memory.get("world_rules", ""),
            "previous_summaries": memory.get("recent_summaries", ""),
            "relevant_events": memory.get("relevant_events", ""),
            "tokens_used": state.get("tokens_used", 0) + memory.get("tokens_consumed", 0),
            "steps_log": state.get("steps_log", []) + [{
                "node": "retrieve_memory",
                "output": "Memory loaded."
            }]
        }
