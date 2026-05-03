import { API_BASE_URL } from '../config';

export interface Conversation {
  _id: string;
  userId: {
    email: string;
    nickname: string | null;
  };
  expertId: {
    email: string;
    nickname: string | null;
  };
  status: 'waiting' | 'active' | 'closed';
  messages: Array<{
    senderId: string;
    text: string;
    timestamp: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export const conversationService = {
  async getConversations(token: string): Promise<Conversation[]> {
    const response = await fetch(`${API_BASE_URL}/api/conversations`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch conversations');
    }

    return response.json();
  },

  async getConversationById(conversationId: string, token: string): Promise<Conversation> {
    const response = await fetch(`${API_BASE_URL}/api/conversations/${conversationId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch conversation');
    }

    return response.json();
  },
};
