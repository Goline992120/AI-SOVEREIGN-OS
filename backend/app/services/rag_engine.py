from typing import List, Dict, Any

class SovereignRagEngine:
    """
    Sovereign In-Memory Vector & Knowledge Retrieval Engine
    Stores documents in an isolated sandbox for long-term project context.
    """
    def __init__(self):
        self.documents: List[Dict[str, Any]] = []

    def add_document(self, doc_id: str, title: str, content: str, metadata: Dict[str, Any] = None):
        self.documents.append({
            "id": doc_id,
            "title": title,
            "content": content,
            "metadata": metadata or {}
        })

    def search_relevant_chunks(self, query: str, top_k: int = 3) -> List[Dict[str, Any]]:
        query_words = set(query.lower().split())
        scored_docs = []
        for doc in self.documents:
            doc_words = set(doc["content"].lower().split())
            intersection = query_words.intersection(doc_words)
            score = len(intersection) / (len(query_words) or 1)
            scored_docs.append((score, doc))
        
        scored_docs.sort(key=lambda x: x[0], reverse=True)
        return [doc for score, doc in scored_docs[:top_k]]
