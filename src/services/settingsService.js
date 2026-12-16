// Settings service — manages guild settings, module toggles, channels, and roles in SQLite
export const description = 'Service layer for reading and updating guild_settings, guild_channels, and guild_roles.';

// Master module definitions (keys match folder names inside src/commands/slash/ and src/commands/msg/)
export const MODULE_DEFINITIONS = {
  moderation: {
    label: 'Moderation',
    description: 'Enables warn, ban, kick, mute, and moderation logging commands.',
    defaultEnabled: true,
    locked: false,
  },
  tickets: {
    label: 'Tickets',
    description: 'Enables support ticket panels, claims, transcripts, and ticket logs.',
    defaultEnabled: true,
    locked: false,
  },
  verification: {
    label: 'Verification',
    description: 'Enables member verification prompts and automated role assignment.',
    defaultEnabled: true,
    locked: false,
  },
  management: {
    label: 'Management',
    description: 'Enables server and role management utilities.',
    defaultEnabled: true,
    locked: false,
  },
  staffutils: {
    label: 'Staff Utilities',
    description: 'Enables internal staff tools and tracking utilities.',
    defaultEnabled: true,
    locked: false,
  },
  logging: {
    label: 'Logging',
    description: 'Enables audit and server event logging.',
    defaultEnabled: true,
    locked: false,
  },
  bot: {
    label: 'Bot Configuration',
    description: 'Core bot settings and module manager (always enabled).',
    defaultEnabled: true,
    locked: true,
  },
};

// Default branding and prefix values
export const DEFAULT_SETTINGS = {
  prefix: 'e.',
  footer_text: 'ARTEMIS System',
  footer_icon: '',
  embed_color: '#5865F2',
};

// Helper to build default modules map
function getDefaultModules() {
  const map = {};
  for (const [key, meta] of Object.entries(MODULE_DEFINITIONS)) {
    map[key] = meta.defaultEnabled;
  }
  return map;
}

// Fetch (or auto-create) guild settings and parsed module states
export function getSettings(client, guildId) {
  const db = client.db.configs.settings;
  let row = db.prepare('SELECT * FROM guild_settings WHERE guild_id = ?').get(guildId);

  if (!row) {
    const defaultModulesJson = JSON.stringify(getDefaultModules());
    db.prepare(`
      INSERT INTO guild_settings (guild_id, prefix, footer_text, footer_icon, embed_color, modules_json)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      guildId,
      DEFAULT_SETTINGS.prefix,
      DEFAULT_SETTINGS.footer_text,
      DEFAULT_SETTINGS.footer_icon,
      DEFAULT_SETTINGS.embed_color,
      defaultModulesJson,
    );
    row = db.prepare('SELECT * FROM guild_settings WHERE guild_id = ?').get(guildId);
  }

  // Merge stored JSON with defaults so newly added modules always appear
  let parsedModules = {};
  try {
    parsedModules = JSON.parse(row.modules_json || '{}');
  } catch {
    parsedModules = {};
  }

  // Strip legacy 'configs' key if present and enforce 'bot: true'
  delete parsedModules.configs;
  const modules = { ...getDefaultModules(), ...parsedModules, bot: true };

  return {
    ...row,
    modules,
  };
}

// Update a single branding/prefix column in guild_settings
export function updateSetting(client, guildId, key, value) {
  const allowedKeys = ['prefix', 'footer_text', 'footer_icon', 'embed_color'];
  if (!allowedKeys.includes(key)) {
    throw new Error(`Invalid setting key: ${key}`);
  }

  // Ensure row exists first
  getSettings(client, guildId);

  const db = client.db.configs.settings;
  db.prepare(`UPDATE guild_settings SET ${key} = ? WHERE guild_id = ?`).run(value, guildId);
  return getSettings(client, guildId);
}

// Toggle or explicitly set a module state in modules_json
export function toggleModule(client, guildId, moduleKey, forceState = null) {
  const meta = MODULE_DEFINITIONS[moduleKey];
  if (!meta) throw new Error(`Unknown module: ${moduleKey}`);
  if (meta.locked) return getSettings(client, guildId).modules;

  const current = getSettings(client, guildId);
  const nextState = typeof forceState === 'boolean' ? forceState : !current.modules[moduleKey];
  const updatedModules = {
    ...current.modules,
    [moduleKey]: nextState,
    bot: true,
  };

  const db = client.db.configs.settings;
  db.prepare('UPDATE guild_settings SET modules_json = ? WHERE guild_id = ?')
    .run(JSON.stringify(updatedModules), guildId);

  return updatedModules;
}

// Fetch or initialize guild channel mappings
export function getChannels(client, guildId) {
  const db = client.db.configs.channels;
  let row = db.prepare('SELECT * FROM guild_channels WHERE guild_id = ?').get(guildId);
  if (!row) {
    db.prepare('INSERT INTO guild_channels (guild_id) VALUES (?)').run(guildId);
    row = db.prepare('SELECT * FROM guild_channels WHERE guild_id = ?').get(guildId);
  }
  return row;
}

// Set a specific channel ID in guild_channels
export function setChannel(client, guildId, key, channelId) {
  const allowedKeys = [
    'mod_log_channel',
    'ticket_log_channel',
    'ticket_category_id',
    'verify_channel_id',
    'welcome_channel_id',
  ];
  if (!allowedKeys.includes(key)) throw new Error(`Invalid channel key: ${key}`);

  getChannels(client, guildId);
  client.db.configs.channels
    .prepare(`UPDATE guild_channels SET ${key} = ? WHERE guild_id = ?`)
    .run(channelId, guildId);
  return getChannels(client, guildId);
}

// Fetch or initialize guild role mappings
export function getRoles(client, guildId) {
  const db = client.db.configs.roles;
  let row = db.prepare('SELECT * FROM guild_roles WHERE guild_id = ?').get(guildId);
  if (!row) {
    db.prepare('INSERT INTO guild_roles (guild_id) VALUES (?)').run(guildId);
    row = db.prepare('SELECT * FROM guild_roles WHERE guild_id = ?').get(guildId);
  }
  return row;
}

// Set a specific role ID in guild_roles
export function setRole(client, guildId, key, roleId) {
  const allowedKeys = [
    'staff_role_id',
    'mod_role_id',
    'verified_role_id',
    'unverified_role_id',
    'mute_role_id',
  ];
  if (!allowedKeys.includes(key)) throw new Error(`Invalid role key: ${key}`);

  getRoles(client, guildId);
  client.db.configs.roles
    .prepare(`UPDATE guild_roles SET ${key} = ? WHERE guild_id = ?`)
    .run(roleId, guildId);
  return getRoles(client, guildId);
}