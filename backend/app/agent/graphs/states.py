from typing import TypedDict, List, Dict, Any

class ChapterState(TypedDict):
    # Inputs
    project_id: str
    chapter_id: str
    chapter_goal: str
    options: Dict[str, Any]

    # Memory context
    main_outline: str
    volume_outline: str
    characters: str
    world_rules: str
    previous_summaries: str
    relevant_events: str

    # Execution state
    chapter_plan: str
    generated_text: str
    summary_text: str

    # Consistency / Review
    issues: List[Dict[str, Any]]
    review_passed: bool
    retry_count: int

    # Meta
    run_id: str
    tokens_used: int
    steps_log: List[Dict[str, Any]]
