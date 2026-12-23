-- Enable pgvector on the application database.
-- Prisma manages relational tables. Vector indexes are created after
-- the LangChain PGVectorStore table exists.

CREATE EXTENSION IF NOT EXISTS vector;
