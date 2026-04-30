/**
 * Tails a log file and feeds new lines through the generic parser,
 * then passes each emitted event to ingestEvent().
 *
 * Uses fs.watchFile (stat-polling) so it works on any filesystem including
 * network mounts and Docker volumes where inotify is unavailable.
 */

import fs from "fs"
import path from "path"
import { ingestEvent } from "./ingest"
import { createState, processLine } from "./log-parser"
import { saAiConfig } from "./parser-config"
import type { AnyEvent } from "../types"

const POLL_INTERVAL_MS = 500

export function startLogWatcher(logPath: string): void {
  const resolved = path.resolve(logPath)
  console.log(`[log-watcher] Watching ${resolved}`)

  let offset = 0
  let buffer = ""
  const state = createState()

  fs.watchFile(resolved, { interval: POLL_INTERVAL_MS, persistent: true }, (curr, prev) => {
    if (curr.size === prev.size) return   // unchanged

    // File was truncated (rotated or cleared) — reset state
    if (curr.size < offset) {
      console.log("[log-watcher] File truncated — resetting offset and parser state")
      offset = 0
      buffer = ""
      Object.assign(state, createState())
    }

    if (curr.size === 0) return   // nothing to read yet

    const fd = fs.openSync(resolved, "r")
    const bytesToRead = curr.size - offset
    const buf = Buffer.alloc(bytesToRead)
    const bytesRead = fs.readSync(fd, buf, 0, bytesToRead, offset)
    fs.closeSync(fd)

    offset += bytesRead
    buffer += buf.toString("utf8", 0, bytesRead)

    const lines = buffer.split("\n")
    // Keep the last (potentially incomplete) chunk in the buffer
    buffer = lines.pop() ?? ""

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) continue

      const events = processLine(trimmed, saAiConfig, state)
      for (const evt of events) {
        // Fire and forget - don't await to avoid blocking log processing
        ingestEvent(evt as AnyEvent).catch((err) => {
          console.error("[log-watcher] ingest error:", err)
        })
      }
    }
  })
}
