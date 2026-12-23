# Developer Documentation Assistant

Local, AI-powered documentation assistant built with Next.js, LangChain.js, LangGraph.js, PostgreSQL, pgvector, HuggingFace Transformers.js, and Ollama.

This project uses JavaScript/TypeScript only. Documents, embeddings, and model inference stay on the local machine.

## Current status

Phase 2 project setup is complete:

- Next.js App Router + TypeScript + Tailwind CSS
- Prisma 7 configured against PostgreSQL
- Application shell and route placeholders

The RAG pipeline, APIs, and full UI are implemented in later phases.

## Prerequisites

- Node.js 20.9+
- PostgreSQL 16 with the `pgvector` extension
- Ollama with `llama3.2:3b`

## Setup

```bash
cp .env.example .env
npm install
npx prisma generate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## pgvector on PostgreSQL 16

Ubuntu currently packages `postgresql-18-pgvector`, while this machine runs PostgreSQL 16. Build the extension for the active cluster:

```bash
sudo apt update
sudo apt install -y postgresql-server-dev-16 build-essential git
git clone --branch v0.8.1 https://github.com/pgvector/pgvector.git /tmp/pgvector
cd /tmp/pgvector
make
sudo make install
psql -d developer_docs -c "CREATE EXTENSION IF NOT EXISTS vector;"
psql -d developer_docs -c "SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';"
```

## Ollama

```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama serve
ollama pull llama3.2:3b
curl http://localhost:11434/api/tags
```

## Environment

See `.env.example`. Do not commit `.env`.
