import { ChatSessionItem, ChatMessageItem } from "../../../../packages/shared/src/types";

class MemoryDatabase {
  private sessions = new Map<string, ChatSessionItem>();
  private messages = new Map<string, ChatMessageItem[]>();

  constructor() {
    const welcomeId = "chat-welcome";
    this.sessions.set(welcomeId, {
      session_id: welcomeId,
      title: "Welcome to ArrowEra Platform",
      preview: "Welcome to ArrowEra AI Platform. How can I assist you with code or analysis today?",
      message_count: 2,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    this.messages.set(welcomeId, [
      {
        id: "msg-welcome-1",
        session_id: welcomeId,
        role: "assistant",
        content: "Welcome to **ArrowEra AI Platform**! Clean architecture active. Ask me questions, perform batch cognitive analyses, or plan workflows.",
        timestamp: new Date().toISOString(),
      },
    ]);
  }

  getSessions(limit = 50): ChatSessionItem[] {
    return Array.from(this.sessions.values())
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .slice(0, limit);
  }

  getSession(id: string): ChatSessionItem | undefined {
    return this.sessions.get(id);
  }

  saveSession(session: ChatSessionItem) {
    this.sessions.set(session.session_id, session);
  }

  getMessages(sessionId: string): ChatMessageItem[] {
    return this.messages.get(sessionId) || [];
  }

  addMessage(sessionId: string, message: ChatMessageItem) {
    if (!this.messages.has(sessionId)) {
      this.messages.set(sessionId, []);
    }
    this.messages.get(sessionId)!.push(message);
  }

  getTotalSessionsCount(): number {
    return this.sessions.size;
  }

  getTotalMessagesCount(): number {
    return Array.from(this.messages.values()).reduce((acc, msgs) => acc + msgs.length, 0);
  }
}

export const db = new MemoryDatabase();
