import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      {
        source: "/",
        destination: "/dashboard",
        permanent: false,
      },
    ];
  },
  serverExternalPackages: [
    "@prisma/client",
    "@prisma/adapter-pg",
    "pg",
    "@huggingface/transformers",
    "@langchain/ollama",
    "ollama",
    "onnxruntime-node",
    "pdf-parse",
    "pdfjs-dist",
    "@langchain/core",
    "@langchain/pgvector",
    "@langchain/langgraph",
    "langsmith",
    "ws",
  ],
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
