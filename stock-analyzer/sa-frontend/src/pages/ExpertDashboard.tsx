import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { socketService } from '../services/socket.service';

interface WaitingUser {
  conversationId: string;
  userId: string;
  createdAt: string;
  user?: {
    email: string;
    nickname: string | null;
  };
}

interface Props {
  onAcceptConversation: (conversationId: string) => void;
}

export function ExpertDashboard({ onAcceptConversation }: Props) {
  const { token, user } = useAuth();
  const [waitingUsers, setWaitingUsers] = useState<WaitingUser[]>([]);

  useEffect(() => {
    if (token && user?.role === 'expert') {
      socketService.connect(token);
      socketService.connectAsExpert();

      const socket = socketService.getSocket();
      
      socket?.on('expert:new_request', (data) => {
        setWaitingUsers(prev => [...prev, data]);
      });

      socket?.on('expert:request_accepted', (data) => {
        setWaitingUsers(prev => prev.filter(u => u.conversationId !== data.conversationId));
      });

      socket?.on('expert:waiting_list', (data) => {
        setWaitingUsers(data);
      });

      return () => {
        socket?.off('expert:new_request');
        socket?.off('expert:request_accepted');
        socket?.off('expert:waiting_list');
      };
    }
  }, [token, user]);

  const handleAccept = (conversationId: string) => {
    socketService.acceptConversation(conversationId);
    onAcceptConversation(conversationId);
  };

  if (!user || user.role !== 'expert') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Access denied. Expert role required.</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-6">
          Expert Dashboard
        </h1>
        
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Waiting Users
          </h2>
          
          {waitingUsers.length === 0 ? (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
              <p className="text-lg">No users waiting at the moment</p>
              <p className="text-sm mt-2">You will be notified when users request your help</p>
            </div>
          ) : (
            <div className="space-y-3">
              {waitingUsers.map((waitingUser) => (
                <div
                  key={waitingUser.conversationId}
                  className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-700/50"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                      <span className="text-purple-600 dark:text-purple-400 font-semibold">
                        {waitingUser.user?.nickname?.[0] || waitingUser.user?.email[0] || 'U'}
                      </span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900 dark:text-gray-100">
                        {waitingUser.user?.nickname || waitingUser.user?.email}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        Requested {new Date(waitingUser.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleAccept(waitingUser.conversationId)}
                    className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white font-medium rounded-lg transition-colors"
                  >
                    Accept
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
