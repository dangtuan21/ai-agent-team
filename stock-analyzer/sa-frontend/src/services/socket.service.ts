import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../config';

class SocketService {
  private socket: Socket | null = null;
  private token: string | null = null;
  private isAuthenticated = false;
  private pendingListeners: Array<{ event: string; callback: (...args: any[]) => void }> = [];

  connect(token: string) {
    if (this.socket?.connected && this.token === token) return this.socket
    this.isAuthenticated = false;
    this.socket?.disconnect()
    this.token = token;

    const wsUrl = API_BASE_URL.replace('http://', 'ws://').replace('https://', 'wss://');

    this.socket = io(wsUrl, {
      auth: { token },
      transports: ['websocket', 'polling']
    });

    this.socket.on('connect', () => {
      this.socket?.emit('authenticate', { token });
    });

    this.socket.on('authenticated', (data) => {
      if (data.success) {
        this.isAuthenticated = true;
        // Register any pending listeners now that socket is authenticated
        this.flushPendingListeners();
      } else {
        this.socket?.disconnect();
      }
    });

    // Debug: log all events except common ones
    this.socket.onAny((event: string, ...args: any[]) => {
      if (!['pong', 'connect', 'disconnect'].includes(event)) {
        console.log(`[socketService] Event received: ${event}`, args.length > 0 ? args[0] : '(no data)');
      }
    });

    return this.socket;
  }

  private flushPendingListeners() {
    console.log(`[socketService] Flushing ${this.pendingListeners.length} pending listeners`);
    this.pendingListeners.forEach(({ event, callback }) => {
      this.socket?.on(event, (data: any) => {
        if (event === 'conversation:started') {
          console.log(`[socketService.on] conversation:started listener called with:`, data);
        }
        callback(data);
      });
    });
    this.pendingListeners = [];
  }

  disconnect() {
    this.isAuthenticated = false;
    this.socket?.disconnect();
    this.socket = null;
    this.token = null;
  }

  // Emit requestExpert immediately if already authenticated, otherwise wait
  requestExpertWhenReady(expertId: string, pricingMode?: Record<string, any>) {
    if (this.isAuthenticated) {
      this.requestExpert(expertId, pricingMode);
    } else {
      const onAuth = (data: any) => {
        if (data.success) this.requestExpert(expertId, pricingMode);
        this.socket?.off('authenticated', onAuth);
      };
      this.socket?.on('authenticated', onAuth);
    }
  }

  getSocket() {
    return this.socket;
  }

  requestExpert(expertId: string, pricingMode?: Record<string, any>) {
    this.socket?.emit('user:request_expert', { expertId, pricingMode });
  }

  sendTyping(conversationId: string, isTyping: boolean) {
    this.socket?.emit('typing', { conversationId, isTyping });
  }

  sendMessage(conversationId: string, text: string) {
    this.socket?.emit('message:send', { conversationId, text });
  }

  endConversation(conversationId: string) {
    this.socket?.emit('conversation:end', { conversationId });
  }

  connectAsExpert() {
    this.socket?.emit('expert:connect');
  }

  acceptConversation(conversationId: string) {
    this.socket?.emit('expert:join', { conversationId });
  }

  on(event: string, callback: (...args: any[]) => void) {
    console.log(`[socketService] Registering listener for ${event}, socket connected: ${this.socket?.connected}, socket id: ${this.socket?.id}`);

    if (!this.socket) {
      console.log(`[socketService] Socket not ready, queuing listener for ${event}`);
      this.pendingListeners.push({ event, callback });
      return;
    }

    this.socket.on(event, (data: any) => {
      if (event === 'conversation:started') {
        console.log(`[socketService.on] conversation:started listener called with:`, data);
      }
      callback(data);
    });
  }

  off(event: string, callback?: (...args: any[]) => void) {
    if (callback) {
      this.socket?.off(event, callback);
    } else {
      this.socket?.removeAllListeners(event);
    }
  }
}

export const socketService = new SocketService();
