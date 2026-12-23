# Developer Documentation Assistant

Local, AI-powered documentation assistant built with Next.js, LangChain.js, LangGraph.js, PostgreSQL, pgvector, HuggingFace Transformers.js, and Ollama.

This project uses JavaScript/TypeScript only. Documents, embeddings, and model inference stay on the local machine.

## Features

- Upload and process PDF, TXT, and Markdown documentation
- Local chunking, embeddings, and pgvector similarity search
- LangGraph RAG workflow with source citations
- Chat history, document management, and dashboard statistics
- Health checks for PostgreSQL, pgvector, and Ollama

## Prerequisites

- Node.js 20.9+
- PostgreSQL with the `pgvector` extension
- Ollama with `llama3.2:3b`

## Setup

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## PostgreSQL and pgvector

This machine keeps the existing PostgreSQL 16 cluster on port 5432. The application uses a dedicated PostgreSQL 18 cluster on port 5433 so pgvector can be installed from Ubuntu packages.

```bash
sudo apt update
sudo apt install -y postgresql-18-pgvector
sudo pg_createcluster 18 docs --port 5433 --start
sudo -u postgres psql -p 5433 -c "CREATE ROLE \"mohamed-yasheer\" LOGIN SUPERUSER;"
sudo -u postgres createdb -p 5433 -O mohamed-yasheer developer_docs
psql -p 5433 -d developer_docs -f prisma/sql/enable-pgvector.sql
npx prisma migrate deploy
```

Relational tables are managed by Prisma migrations. The pgvector extension is enabled separately. After the first vector write, the application creates the `document_chunk_embeddings` table and an HNSW cosine index.

## Ollama

```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama pull llama3.2:3b
```

If the systemd service cannot see models in your home directory, start a user-level server and point `.env` at it:

```bash
OLLAMA_HOST=127.0.0.1:11435 ollama serve
```

```env
OLLAMA_BASE_URL="http://localhost:11435"
OLLAMA_MODEL="llama3.2:3b"
```

## Environment

See `.env.example`. Do not commit `.env`.

Important values:

- `DATABASE_URL`
- `OLLAMA_BASE_URL`
- `OLLAMA_MODEL`
- `EMBEDDING_MODEL`
- `RAG_TOP_K`
- `RAG_SIMILARITY_THRESHOLD`

## Demo

1. Start PostgreSQL on port 5433, the user Ollama server, and `npm run dev`.
2. Open Document Upload and upload `tests/fixtures/postgres-docs.md`.
3. Open AI Chat Assistant and ask: `Where are document embeddings stored?`
4. Confirm the answer cites the uploaded file and shows retrieved snippets.
5. Ask an unrelated question and confirm the fallback response.

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm test
```

## API

- `POST /api/documents/upload`
- `GET /api/documents`
- `GET /api/documents/[id]`
- `DELETE /api/documents/[id]`
- `POST /api/chat`
- `GET /api/chat/history`
- `GET /api/chat/[id]`
- `DELETE /api/chat/[id]`
- `GET /api/health`
- `GET /api/dashboard`

## Architecture

1. Upload stores the file locally and records metadata in PostgreSQL.
2. Text is extracted, split into chunks, and embedded with Transformers.js.
3. Prisma stores chunk text. LangChain PGVectorStore stores embeddings with the same chunk IDs.
4. A question is embedded and searched in pgvector.
5. LangGraph validates context, generates an answer with Ollama, and attaches real source references.
6. Conversations and citations are stored in PostgreSQL.
