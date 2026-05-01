import chokidar from 'chokidar';
import { LogParser } from './parser.js';
import { LogEntry, LogPattern } from '../types/index.js';

export type LogEntryHandler = (entry: LogEntry) => void;

export class LogWatcher {
  private watcher: chokidar.FSWatcher | null = null;
  private parser: LogParser;
  private logDirs: string[];
  private handlers: LogEntryHandler[] = [];

  constructor(logDirs: string[], patterns: LogPattern[] = [], private team?: string) {
    this.logDirs = logDirs;
    this.parser = new LogParser(patterns);
  }

  /**
   * Start watching log directories
   */
  start(): void {
    if (this.watcher) {
      console.log('Log watcher already running');
      return;
    }

    console.log(`Starting log watcher for directories: ${this.logDirs.join(', ')}`);

    this.watcher = chokidar.watch(this.logDirs, {
      ignored: /^\./, // ignore dotfiles
      persistent: true,
      ignoreInitial: false, // Process existing files
      followSymlinks: true,
    });

    this.watcher
      .on('add', (path: string) => this.handleFile(path))
      .on('change', (path: string) => this.handleFile(path))
      .on('error', (error: Error) => console.error(`Log watcher error: ${error}`));

    // Manually scan for existing files
    this.scanExistingFiles();
  }

  /**
   * Scan for existing log files and process them
   */
  private async scanExistingFiles(): Promise<void> {
    const fs = await import('fs');
    const path = await import('path');

    for (const logDir of this.logDirs) {
      try {
        if (fs.existsSync(logDir)) {
          const files = fs.readdirSync(logDir);
          for (const file of files) {
            if (!file.startsWith('.')) {
              const filePath = path.join(logDir, file);
              const stat = fs.statSync(filePath);
              if (stat.isFile()) {
                console.log(`Processing existing file: ${filePath}`);
                await this.handleFile(filePath);
              }
            }
          }
        }
      } catch (error) {
        console.error(`Error scanning directory ${logDir}:`, error);
      }
    }
  }

  /**
   * Stop watching log directories
   */
  stop(): void {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
      console.log('Log watcher stopped');
    }
  }

  /**
   * Handle file changes
   */
  private async handleFile(path: string): Promise<void> {
    try {
      const fs = await import('fs');
      const content = fs.readFileSync(path, 'utf-8');
      const lines = content.split('\n');

      let processedCount = 0;
      for (const line of lines) {
        if (line.trim()) {
          const entry = this.parser.parse(line, this.team);
          if (entry) {
            processedCount++;
            this.notifyHandlers(entry);
          }
        }
      }
    } catch (error) {
      console.error(`Error reading log file ${path}:`, error);
    }
  }

  /**
   * Register a handler for log entries
   */
  onLogEntry(handler: LogEntryHandler): void {
    this.handlers.push(handler);
  }

  /**
   * Notify all registered handlers
   */
  private notifyHandlers(entry: LogEntry): void {
    for (const handler of this.handlers) {
      try {
        handler(entry);
      } catch (error) {
        console.error('Error in log entry handler:', error);
      }
    }
  }

  /**
   * Set log patterns
   */
  setPatterns(patterns: LogPattern[]): void {
    this.parser.setPatterns(patterns);
  }
}
