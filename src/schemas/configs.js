// Schema definitions for db/configs/ databases
export const folder = 'configs';
export const description = 'SQLite table schemas for guild settings, channels, and roles.';

export const schemas = {
  // db/configs/settings.db
  settings: `
    CREATE TABLE IF NOT EXISTS guild_settings (
      guild_id TEXT PRIMARY KEY,
      prefix TEXT DEFAULT 'e.',
      footer_text TEXT DEFAULT 'ARTEMIS System',
      footer_icon TEXT DEFAULT '',
      embed_color TEXT DEFAULT '#5865F2',
      modules_json TEXT DEFAULT '{"moderation":true,"tickets":true,"verification":true,"configs":true}'
    );
  `,

  // db/configs/channels.db
  channels: `
    CREATE TABLE IF NOT EXISTS guild_channels (
      guild_id TEXT PRIMARY KEY,
      mod_log_channel TEXT,
      ticket_log_channel TEXT,
      ticket_category_id TEXT,
      verify_channel_id TEXT,
      welcome_channel_id TEXT
    );
  `,

  // db/configs/roles.db
  roles: `
    CREATE TABLE IF NOT EXISTS guild_roles (
      guild_id TEXT PRIMARY KEY,
      staff_role_id TEXT,
      mod_role_id TEXT,
      verified_role_id TEXT,
      unverified_role_id TEXT,
      mute_role_id TEXT
    );
  `,
};