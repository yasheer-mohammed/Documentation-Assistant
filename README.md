# Developer Documentation Assistant

Local, AI-powered documentation assistant built with Next.js, LangChain.js, LangGraph.js, PostgreSQL, pgvector, HuggingFace Transformers.js, and Ollama.

This project uses JavaScript/TypeScript only. Documents, embeddings, and model inference stay on the local machine.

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

Relational tables are managed by Prisma migrations. The pgvector extension is enabled separately because it is a database extension, not an application table.

## Ollama

```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama pull llama3.2:3b
curl http://localhost:11434/api/tags
```

If the systemd service is already running, do not start a second `ollama serve`.

## Environment

See `.env.example`. Do not commit `.env`.
