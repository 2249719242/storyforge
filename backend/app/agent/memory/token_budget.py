import tiktoken
import logging

class TokenBudget:
    def __init__(self, max_tokens: int = 6000):
        self.max_tokens = max_tokens
        try:
            self.encoder = tiktoken.encoding_for_model("gpt-4")
        except:
            self.encoder = tiktoken.get_encoding("cl100k_base")
        self.slots = []

    def _count_tokens(self, text: str) -> int:
        if not text: return 0
        return len(self.encoder.encode(text))
        
    def _truncate(self, text: str, max_t: int) -> str:
        tokens = self.encoder.encode(text)
        if len(tokens) <= max_t: return text
        return self.encoder.decode(tokens[:max_t])

    def allocate(self, name: str, content: str, priority: int):
        self.slots.append({
            "name": name,
            "content": content,
            "priority": priority,
            "tokens": self._count_tokens(content),
        })

    def build(self) -> dict:
        sorted_slots = sorted(self.slots, key=lambda s: s["priority"])
        result = {}
        remaining = self.max_tokens

        for slot in sorted_slots:
            if slot["tokens"] <= remaining:
                result[slot["name"]] = slot["content"]
                remaining -= slot["tokens"]
            elif slot["priority"] <= 2:
                truncated = self._truncate(slot["content"], remaining)
                result[slot["name"]] = truncated
                remaining = 0
                
        result["tokens_consumed"] = self.max_tokens - remaining
        return result
