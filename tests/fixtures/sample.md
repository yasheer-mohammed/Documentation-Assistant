# LangGraph Workflow

The RAG workflow uses LangGraph.js to orchestrate retrieval and answer generation.

## Nodes

1. Receive the user question.
2. Process the query.
3. Retrieve relevant document chunks.
4. Validate retrieved context.
5. Generate an answer with Ollama.
6. Attach source references from retrieved chunks.

If context is insufficient, return the fallback response.
