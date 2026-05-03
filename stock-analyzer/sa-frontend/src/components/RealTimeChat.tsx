import { useEffect, useState, useRef } from 'react';
import { socketService } from '../services/socket.service';
import { useAuth } from '../contexts/AuthContext';

interface Message {
  senderId: string;
  text: string;
  timestamp: string;
}

interface Props {
  conversationId: string;
  onEndConversation: () => void;
}

export function RealTimeChat({ conversationId, onEndConversation }: Props) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const socket = socketService.getSocket();
    
    socket?.on('message:receive', (data) => {
      if (data.conversationId === conversationId) {
        setMessages(prev => [...prev, data]);
      }
    });

    socket?.on('typing', (data) => {
      if (data.conversationId === conversationId && data.senderId !== user?.id) {
        setIsTyping(data.isTyping);
      }
    });

    socket?.on('conversation:started', (data) => {
      if (data.conversationId === conversationId) {
        setIsConnected(true);
      }
    });

    socket?.on('conversation:ended', (data) => {
      if (data.conversationId === conversationId) {
        setIsConnected(false);
      }
    });

    return () => {
      socket?.off('message:receive');
      socket?.off('typing');
      socket?.off('conversation:started');
      socket?.off('conversation:ended');
    };
  }, [conversationId, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (inputText.trim() && isConnected) {
      socketService.sendMessage(conversationId, inputText);
      setMessages(prev => [...prev, {
        senderId: user?.id || '',
        text: inputText,
        timestamp: new Date().toISOString()
      }]);
      setInputText('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    socketService.sendTyping(conversationId, e.target.value.length > 0);
  };

  const handleEndConversation = () => {
    socketService.endConversation(conversationId);
    onEndConversation();
  };

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mb-4"></div>
        <p className="text-gray-600 dark:text-gray-400">Waiting for expert to join...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-96 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 dark:text-gray-400 py-8">
            Conversation started. Say hello!
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.senderId === user?.id ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[70%] px-4 py-2 rounded-lg ${
                  msg.senderId === user?.id
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
                }`}
              >
                <p className="text-sm">{msg.text}</p>
                <p className="text-xs mt-1 opacity-70">
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))
        )}
        {isTyping && (
          <div className="text-gray-500 dark:text-gray-400 text-sm">
            Expert is typing...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="Type a message..."
            disabled={!isConnected}
          />
          <button
            onClick={handleSend}
            disabled={!inputText.trim() || !isConnected}
            className="px-6 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-300 dark:disabled:bg-gray-700 text-white rounded-lg transition-colors"
          >
            Send
          </button>
        </div>
        <button
          onClick={handleEndConversation}
          className="mt-2 w-full px-4 py-2 border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors text-sm"
        >
          End Conversation
        </button>
      </div>
    </div>
  );
}
