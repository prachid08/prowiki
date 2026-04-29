"""
Benchmark Engine for LLM Model Comparison

Compares response quality and speed across different Ollama models.
"""

import asyncio
import logging
import time
from typing import Dict, Any, List, Optional
from datetime import date
import httpx

logger = logging.getLogger(__name__)


class BenchmarkEngine:
    """Compare response quality across different LLM models."""
    
    # Benchmark questions covering different query types
    BENCHMARK_QUESTIONS = [
        {
            "question": "What is the standard procedure for handling customer complaints?",
            "category": "document_search",
            "expected_keywords": ["complaint", "customer", "procedure", "resolution", "escalate"]
        },
        {
            "question": "What were total sales last month?",
            "category": "data_query",
            "expected_keywords": ["sales", "revenue", "$", "total", "month"]
        },
        {
            "question": "Summarize the employee vacation policy in 3 sentences.",
            "category": "summarization",
            "expected_keywords": ["vacation", "days", "request", "approval"]
        },
        {
            "question": "Compare Q1 and Q2 revenue performance.",
            "category": "comparison",
            "expected_keywords": ["Q1", "Q2", "revenue", "increase", "decrease", "growth"]
        },
        {
            "question": "What safety protocols should be followed in the warehouse?",
            "category": "complex_search",
            "expected_keywords": ["safety", "protocol", "warehouse", "equipment", "emergency"]
        }
    ]
    
    def __init__(self):
        from .config import RAGConfig
        self.config = RAGConfig
        
    def _calculate_score(self, response: str, expected_keywords: List[str]) -> float:
        """
        Calculate a response quality score based on:
        - Keyword coverage
        - Response length (not too short, not too long)
        - Coherence (no obvious errors)
        """
        if not response:
            return 0.0
        
        response_lower = response.lower()
        
        # Keyword coverage (0-50 points)
        keyword_matches = sum(1 for kw in expected_keywords if kw.lower() in response_lower)
        keyword_score = (keyword_matches / len(expected_keywords)) * 50
        
        # Response length scoring (0-30 points)
        # Ideal: 100-500 chars for simple, 200-1000 for complex
        length = len(response)
        if length < 50:
            length_score = 5  # Too short
        elif length < 100:
            length_score = 15
        elif length < 500:
            length_score = 30  # Ideal
        elif length < 1000:
            length_score = 25
        else:
            length_score = 15  # Too verbose
        
        # Coherence check (0-20 points)
        coherence_score = 20
        
        # Penalize for obvious issues
        error_indicators = ["i cannot", "i don't know", "error", "failed", "unable to"]
        if any(indicator in response_lower for indicator in error_indicators):
            coherence_score -= 10
        
        # Check for repetition (sign of model issues)
        words = response_lower.split()
        if len(words) > 10:
            unique_ratio = len(set(words)) / len(words)
            if unique_ratio < 0.3:  # Too much repetition
                coherence_score -= 10
        
        total_score = keyword_score + length_score + coherence_score
        return min(100, max(0, total_score))
    
    async def _query_with_model(self, question: str, model_name: str, timeout: float = 60.0) -> str:
        """Execute a query using a specific model."""
        from .config import RAGConfig
        
        prompt = f"""You are a helpful AI assistant. Answer the following question concisely.

Question: {question}

Answer:"""
        
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.post(
                    f"{RAGConfig.OLLAMA_BASE_URL}/api/generate",
                    json={
                        "model": model_name,
                        "prompt": prompt,
                        "stream": False,
                        "options": {"temperature": 0.7}
                    }
                )
                response.raise_for_status()
                return response.json().get("response", "")
        except Exception as e:
            logger.error(f"Model query failed for {model_name}: {e}")
            return f"Error: {str(e)}"
    
    async def benchmark_model(self, model_name: str) -> Dict[str, Any]:
        """Run benchmark suite against a single model."""
        logger.info(f"Starting benchmark for model: {model_name}")
        
        results = []
        total_start = time.time()
        
        for q in self.BENCHMARK_QUESTIONS:
            try:
                start_time = time.time()
                response = await self._query_with_model(q["question"], model_name)
                elapsed = time.time() - start_time
                
                # Score response based on keywords and quality
                score = self._calculate_score(response, q["expected_keywords"])
                
                results.append({
                    "question": q["question"],
                    "category": q["category"],
                    "response_time_ms": int(elapsed * 1000),
                    "score": round(score, 1),
                    "response_preview": response[:300] if response else "",
                    "success": not response.startswith("Error:")
                })
                
                logger.info(f"  {q['category']}: {score:.1f} pts, {elapsed:.2f}s")
                
            except Exception as e:
                logger.error(f"Benchmark question failed: {e}")
                results.append({
                    "question": q["question"],
                    "category": q["category"],
                    "response_time_ms": 0,
                    "score": 0,
                    "response_preview": f"Error: {str(e)}",
                    "success": False
                })
        
        total_time = time.time() - total_start
        successful_results = [r for r in results if r["success"]]
        
        return {
            "model": model_name,
            "total_time_seconds": round(total_time, 2),
            "avg_response_time_ms": (
                int(sum(r["response_time_ms"] for r in successful_results) / len(successful_results))
                if successful_results else 0
            ),
            "avg_score": (
                round(sum(r["score"] for r in successful_results) / len(successful_results), 1)
                if successful_results else 0
            ),
            "success_rate": round(len(successful_results) / len(results) * 100, 1),
            "results": results
        }
    
    async def compare_models(self, models: List[str]) -> Dict[str, Any]:
        """Compare multiple models and rank them."""
        logger.info(f"Starting benchmark comparison for {len(models)} models: {models}")
        
        benchmarks = []
        for model in models:
            try:
                result = await self.benchmark_model(model)
                benchmarks.append(result)
            except Exception as e:
                logger.error(f"Failed to benchmark {model}: {e}")
                benchmarks.append({
                    "model": model,
                    "error": str(e),
                    "avg_score": 0,
                    "avg_response_time_ms": 0,
                    "success_rate": 0
                })
        
        # Sort by combined score (quality weighted more than speed)
        # Score formula: avg_score * (1 + speed_bonus)
        # Speed bonus: faster = better, max 0.2 bonus
        def calculate_rank_score(b: Dict) -> float:
            if b.get("error"):
                return 0
            avg_score = b.get("avg_score", 0)
            avg_time = b.get("avg_response_time_ms", 10000)
            # Speed bonus: 0.2 for < 1s, 0.1 for < 3s, 0 for > 5s
            if avg_time < 1000:
                speed_bonus = 0.2
            elif avg_time < 3000:
                speed_bonus = 0.1
            elif avg_time < 5000:
                speed_bonus = 0.05
            else:
                speed_bonus = 0
            
            return avg_score * (1 + speed_bonus)
        
        benchmarks.sort(key=calculate_rank_score, reverse=True)
        
        # Add rank to each benchmark
        for i, b in enumerate(benchmarks):
            b["rank"] = i + 1
        
        recommendation = benchmarks[0]["model"] if benchmarks and not benchmarks[0].get("error") else None
        
        return {
            "benchmarks": benchmarks,
            "recommendation": recommendation,
            "models_tested": len(models),
            "timestamp": date.today().isoformat()
        }
    
    def get_benchmark_questions(self) -> List[Dict[str, str]]:
        """Return the list of benchmark questions for display."""
        return [
            {"question": q["question"], "category": q["category"]}
            for q in self.BENCHMARK_QUESTIONS
        ]
