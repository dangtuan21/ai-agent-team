import type { Response } from "express";
import type { AnyEvent } from "../types";

const clients = new Set<Response>();

export function addClient(res: Response): void {
  clients.add(res);
  res.on("close", () => clients.delete(res));
}

export function broadcast(event: AnyEvent): void {
  if (clients.size === 0) return;
  const line = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of clients) {
    res.write(line);
  }
}

export function clientCount(): number {
  return clients.size;
}
