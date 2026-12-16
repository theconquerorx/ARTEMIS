// Slash command registrar — syncs active module commands to your private guild
import { REST, Routes, InteractionContextType } from 'discord.js';
import { getSettings } from '../services/settingsService.js';

export const description = 'Filters slash commands by enabled SQLite modules and syncs them to the target guild.';

export async function registerSlashCommands(client) {
  const clientId = process.env.CLIENT_ID || client.user?.id;
  const guildId = process.env.GUILD_ID;

  // Validate required environment variables
  if (!clientId || !guildId) {
    console.error('[REG_ERR_VAR] Missing CLIENT_ID or GUILD_ID in .env');
    return;
  }

  if (!client.sCommands || client.sCommands.size === 0) {
    console.warn('[REG_WARN_NOCMD] No slash commands found to register.');
    return;
  }

  // Load enabled module flags from SQLite for this guild
  const settings = client.db?.configs?.settings ? getSettings(client, guildId) : null;
  const enabledModules = settings?.modules || {};

  const commands = [];
  const commandNames = new Set();

  for (const command of client.sCommands.values()) {
    try {
      // Skip commands belonging to disabled modules (bot category stays always active)
      const category = command.category;
      if (category && category !== 'bot' && enabledModules[category] === false) {
        continue;
      }

      const commandData =
        typeof command.data?.toJSON === 'function'
          ? command.data.toJSON()
          : { ...command.data };

      if (!commandData?.name) {
        throw new Error('Missing command name/data');
      }

      // Restrict slash commands to server usage only
      commandData.contexts ??= [InteractionContextType.Guild];

      // Prevent duplicate command registration
      if (commandNames.has(commandData.name)) continue;

      commandNames.add(commandData.name);
      commands.push(commandData);
    } catch (err) {
      console.error(`[REG_ERR_FAIL] Failed processing command: ${err.message}`);
    }
  }

  console.log(`[REG_INFO] Syncing ${commands.length} active commands to guild ${guildId}`);
  if (commandNames.size > 0) {
    console.log(`[REG_LIST] ${Array.from(commandNames).join(', ')}`);
  }

  const rest = new REST({ version: '10' }).setToken(process.env.LOGIN);

  rest.on('rateLimited', (info) => {
    console.warn('[REG_RATELIMIT]', JSON.stringify(info, null, 2));
  });

  try {
    await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
      body: commands,
    });
    console.log('[REG_SUCCESS] Guild slash commands synced.');
  } catch (err) {
    console.error('[REG_ERR_FAIL] Failed to sync slash commands:', err);
  }
}