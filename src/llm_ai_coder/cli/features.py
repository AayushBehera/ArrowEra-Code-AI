"""Advanced LLM features: search, reasoning, RAG."""

from typing import List, Dict, Optional
import json
from pathlib import Path

from .config import get_config
from .models import get_model_manager
from .formatting import (
    print_header, print_info, print_error, print_success,
    console, print_table
)


class SemanticSearch:
    """Simple semantic search using embeddings."""
    
    def __init__(self):
        self.config = get_config()
        self.documents: List[str] = []
        self.embeddings: List[List[float]] = []
        self.embeddings_file = self.config.data_dir / "embeddings.json"
        
        try:
            from sentence_transformers import SentenceTransformer
            self.encoder = SentenceTransformer('all-MiniLM-L6-v2')
        except ImportError:
            self.encoder = None
            print_info("Install sentence-transformers for semantic search: pip install sentence-transformers")
    
    def index_documents(self, docs: List[str], save: bool = True):
        """Index documents with embeddings."""
        if self.encoder is None:
            print_error("Sentence-transformers not installed")
            return False
        
        try:
            print_info(f"Indexing {len(docs)} documents...")
            self.documents = docs
            self.embeddings = self.encoder.encode(docs).tolist()
            
            if save:
                self.save_index()
            
            print_success(f"Indexed {len(docs)} documents")
            return True
        except Exception as e:
            print_error(f"Indexing failed: {e}")
            return False
    
    def search(self, query: str, top_k: int = 5) -> List[tuple]:
        """Search for similar documents."""
        if not self.embeddings or self.encoder is None:
            print_error("No documents indexed")
            return []
        
        try:
            import numpy as np
            
            query_emb = self.encoder.encode(query)
            scores = np.dot(self.embeddings, query_emb)
            top_indices = np.argsort(scores)[-top_k:][::-1]
            
            results = [
                (self.documents[i], float(scores[i]))
                for i in top_indices
            ]
            
            return results
        except Exception as e:
            print_error(f"Search failed: {e}")
            return []
    
    def save_index(self):
        """Save embeddings to disk."""
        try:
            data = {
                "documents": self.documents,
                "embeddings": self.embeddings,
            }
            with open(self.embeddings_file, 'w') as f:
                json.dump(data, f)
        except (IOError, OSError) as e:
            print_error(f"Failed to save index: {e}")
        except Exception as e:
            print_error(f"Unexpected error saving index: {e}")

    def load_index(self):
        """Load embeddings from disk."""
        if self.embeddings_file.exists():
            try:
                with open(self.embeddings_file, 'r') as f:
                    data = json.load(f)
                self.documents = data.get("documents", [])
                self.embeddings = data.get("embeddings", [])
                return True
            except json.JSONDecodeError as e:
                print_error(f"Corrupted embeddings index file: {e}")
                return False
            except (IOError, OSError) as e:
                print_error(f"Failed to load index: {e}")
                return False
            except Exception as e:
                print_error(f"Unexpected error loading index: {e}")
                return False
        return False


class ReasoningEngine:
    """Simple reasoning and problem-solving."""
    
    @staticmethod
    def chain_of_thought(problem: str, steps: int = 3) -> str:
        """
        Generate step-by-step reasoning.
        
        Args:
            problem: Problem to reason about.
            steps: Number of reasoning steps.
        
        Returns:
            Reasoning output with steps.
        """
        manager = get_model_manager()
        
        if not manager.is_loaded():
            print_error("No model loaded")
            return ""
        
        print_header("🤔 Chain of Thought Reasoning")
        console.print(f"Problem: {problem}\n")
        
        full_response = ""
        
        # Step 1: Understand the problem
        console.print("[bold cyan]Step 1: Understanding the Problem[/bold cyan]")
        prompt1 = f"What is the key question in: {problem}?\nAnswer:"
        response1 = manager.generate(prompt1, max_tokens=120, temperature=0.5)
        if not response1.startswith("❌"):
            console.print(response1)
            full_response += response1 + "\n"
        console.print()
        
        # Step 2: Identify key factors
        console.print("[bold cyan]Step 2: Identifying Key Factors[/bold cyan]")
        prompt2 = f"What are the important factors to consider for: {problem}?\nFactors:"
        response2 = manager.generate(prompt2, max_tokens=120, temperature=0.5)
        if not response2.startswith("❌"):
            console.print(response2)
            full_response += response2 + "\n"
        console.print()
        
        # Step 3: Develop solution
        console.print("[bold cyan]Step 3: Solution Approach[/bold cyan]")
        prompt3 = f"How would you solve this: {problem}?\nSolution:"
        response3 = manager.generate(prompt3, max_tokens=150, temperature=0.6)
        if not response3.startswith("❌"):
            console.print(response3)
            full_response += response3 + "\n"
        console.print()
        
        return full_response
    
    @staticmethod
    def explain_concept(concept: str) -> str:
        """Generate an explanation of a concept."""
        manager = get_model_manager()
        
        if not manager.is_loaded():
            print_error("No model loaded")
            return ""
        
        print_header(f"📚 Explaining: {concept}")
        
        # Simple explanation
        console.print("[bold cyan]Definition:[/bold cyan]")
        prompt1 = f"{concept} is best defined as:"
        response1 = manager.generate(prompt1, max_tokens=150, temperature=0.5)
        if not response1.startswith("❌"):
            console.print(response1)
        console.print()
        
        # Key aspects
        console.print("[bold cyan]Key Aspects:[/bold cyan]")
        prompt2 = f"The main characteristics of {concept} are:"
        response2 = manager.generate(prompt2, max_tokens=120, temperature=0.5)
        if not response2.startswith("❌"):
            console.print(response2)
        console.print()
        
        # Example
        console.print("[bold cyan]Example:[/bold cyan]")
        prompt3 = f"A good example of {concept} in real life is:"
        response3 = manager.generate(prompt3, max_tokens=100, temperature=0.6)
        if not response3.startswith("❌"):
            console.print(response3)
        console.print()
        
        return f"{response1}\n{response2}\n{response3}"


class DataProcessor:
    """Process and analyze data."""
    
    @staticmethod
    def summarize_text(text: str, max_length: int = 150) -> str:
        """Generate a summary of text."""
        manager = get_model_manager()
        
        if not manager.is_loaded():
            print_error("No model loaded")
            return ""
        
        prompt = f"""Summarize the following text in {max_length} words or less:

{text}

Summary:"""
        
        response = manager.generate(prompt, max_tokens=max_length)
        return response if not response.startswith("❌") else ""
    
    @staticmethod
    def extract_keywords(text: str) -> List[str]:
        """Extract keywords from text."""
        manager = get_model_manager()
        
        if not manager.is_loaded():
            return []
        
        prompt = f"""Extract the top 10 keywords from this text, separated by commas:

{text}

Keywords:"""
        
        response = manager.generate(prompt, max_tokens=100)
        
        if not response.startswith("❌"):
            # Parse keywords (simple comma split)
            keywords = [k.strip() for k in response.split(",")]
            return keywords
        
        return []
    
    @staticmethod
    def classify_sentiment(text: str) -> str:
        """Classify sentiment of text."""
        manager = get_model_manager()
        
        if not manager.is_loaded():
            return "unknown"
        
        prompt = f"""Classify the sentiment of this text as positive, negative, or neutral:

{text}

Sentiment:"""
        
        response = manager.generate(prompt, max_tokens=20)
        
        if not response.startswith("❌"):
            sentiment = response.lower().strip()
            if "positive" in sentiment:
                return "positive"
            elif "negative" in sentiment:
                return "negative"
            else:
                return "neutral"
        
        return "unknown"
