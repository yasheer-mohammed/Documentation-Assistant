import { prisma } from "@/lib/database/prisma";
import { runRagWorkflow } from "@/lib/rag/rag-graph";
import { receiveQuestion } from "@/lib/rag/query-processor";
import type { ChatAnswer, ChatTurn, SourceReference } from "@/types/chat";

function asSources(value: unknown): SourceReference[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is SourceReference => {
    return Boolean(
      item &&
        typeof item === "object" &&
        "chunkId" in item &&
        "originalName" in item,
    );
  });
}

export async function listConversations() {
  return prisma.conversation.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      _count: {
        select: { messages: true },
      },
    },
  });
}

export async function getConversation(id: string) {
  return prisma.conversation.findUnique({
    where: { id },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

export async function deleteConversation(id: string) {
  const existing = await prisma.conversation.findUnique({ where: { id } });
  if (!existing) {
    throw new Error("Conversation not found.");
  }

  await prisma.conversation.delete({ where: { id } });
  return { id };
}

export async function askQuestion(input: {
  question: unknown;
  conversationId?: string;
  documentId?: string;
}): Promise<ChatAnswer> {
  const question = receiveQuestion(input.question);

  let conversation = input.conversationId
    ? await prisma.conversation.findUnique({
        where: { id: input.conversationId },
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
          },
        },
      })
    : null;

  if (input.conversationId && !conversation) {
    throw new Error("Conversation not found.");
  }

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        title: question.slice(0, 80),
      },
      include: {
        messages: true,
      },
    });
  }

  const history: ChatTurn[] = conversation.messages.map((message) => ({
    role: message.role,
    content: message.content,
  }));

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "USER",
      content: question,
    },
  });

  const result = await runRagWorkflow({
    question,
    documentId: input.documentId,
    history,
  });

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "ASSISTANT",
      content: result.answer,
      sources: result.sources,
    },
  });

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { updatedAt: new Date() },
  });

  return {
    conversationId: conversation.id,
    answer: result.answer,
    sources: result.sources,
    usedFallback: result.usedFallback,
  };
}

export function serializeConversation(
  conversation: NonNullable<Awaited<ReturnType<typeof getConversation>>>,
) {
  return {
    ...conversation,
    messages: conversation.messages.map((message) => ({
      ...message,
      sources: asSources(message.sources),
    })),
  };
}
