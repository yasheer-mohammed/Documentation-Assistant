import { prisma } from "@/lib/database/prisma";

export async function getDashboardStats() {
  const [
    totalDocuments,
    processedDocuments,
    failedDocuments,
    totalChunks,
    totalQuestions,
    totalConversations,
    recentDocuments,
    recentConversations,
  ] = await Promise.all([
    prisma.document.count(),
    prisma.document.count({ where: { status: "COMPLETED" } }),
    prisma.document.count({ where: { status: "FAILED" } }),
    prisma.documentChunk.count(),
    prisma.message.count({ where: { role: "USER" } }),
    prisma.conversation.count(),
    prisma.document.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        originalName: true,
        fileType: true,
        status: true,
        totalChunks: true,
        createdAt: true,
      },
    }),
    prisma.conversation.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        updatedAt: true,
        _count: { select: { messages: true } },
      },
    }),
  ]);

  return {
    totalDocuments,
    processedDocuments,
    failedDocuments,
    totalChunks,
    totalQuestions,
    totalConversations,
    recentDocuments,
    recentConversations,
  };
}
