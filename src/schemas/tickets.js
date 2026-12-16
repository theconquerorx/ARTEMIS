// Schema definitions for db/tickets/ databases
export const folder = 'tickets';
export const description = 'SQLite table schemas for active tickets, transcripts, and ticket logs.';

export const schemas = {
  // db/tickets/tickets.db
  tickets: `
    CREATE TABLE IF NOT EXISTS tickets (
      channel_id TEXT PRIMARY KEY,
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      claimed_by TEXT,
      category TEXT DEFAULT 'general',
      status TEXT DEFAULT 'open',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `,

  // db/tickets/transcripts.db
  transcripts: `
    CREATE TABLE IF NOT EXISTS transcripts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel_id TEXT NOT NULL,
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      closed_by TEXT NOT NULL,
      messages_json TEXT NOT NULL,
      closed_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `,

  // db/tickets/logs.db
  logs: `
    CREATE TABLE IF NOT EXISTS ticket_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      action TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `,
};