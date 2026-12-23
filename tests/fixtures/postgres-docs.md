# Local Documentation Assistant Guide

## Storage

PostgreSQL stores document metadata, chunks, conversations, and messages.
The pgvector extension stores 384-dimensional embeddings generated locally by Xenova/all-MiniLM-L6-v2.

## Retrieval

When a developer asks a question, the assistant embeds the question, searches pgvector with cosine similarity, and retrieves the top matching chunks.
Results can be filtered by document ID and by a similarity threshold.

## LangGraph workflow

The RAG workflow uses LangGraph.js with these nodes:

1. Receive the user question.
2. Process the query.
3. Retrieve relevant document chunks.
4. Validate retrieved context.
5. Generate an answer with Ollama Llama 3.2.
6. Attach source references from retrieved chunks.

If retrieved context is insufficient, the assistant returns:
"I couldn't find sufficient information in the uploaded documentation to answer this question."

## Local models

Ollama runs Llama 3.2 3B locally. No paid AI API keys are required.
Embeddings and generation stay on this machine.
