import { SSEEvent } from '../types/index.js';

export class SSEServer {
  private clients: Set<any> = new Set();

  /**
   * Add a client connection
   */
  addClient(res: any): void {
    this.clients.add(res);
    
    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');

    // Send initial connection message
    this.send(res, {
      type: 'connection',
      data: { message: 'Connected to Agent Monitor SSE' },
    });

    // Remove client on connection close
    res.on('close', () => {
      this.clients.delete(res);
    });
  }

  /**
   * Broadcast an event to all connected clients
   */
  broadcast(event: SSEEvent): void {
    for (const client of this.clients) {
      this.send(client, event);
    }
  }

  /**
   * Send an event to a specific client
   */
  private send(res: any, event: SSEEvent): void {
    try {
      const data = `event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`;
      res.write(data);
    } catch (error) {
      console.error('Error sending SSE event:', error);
      this.clients.delete(res);
    }
  }

  /**
   * Get the number of connected clients
   */
  getClientCount(): number {
    return this.clients.size;
  }
}
