// Message command router — executes prefix commands when the module is enabled
import { Events } from 'discord.js';
import { getSettings } from '../services/settingsService.js';

export const name = Events.MessageCreate;
export const once = false;
export const description = 'Parses guild prefix and routes message commands to their handlers.';

export async function execute(message, client) {
  if (!message.guild || message.author.bot) return;

  const stg = getSettings(client, message.guild.id);
  const prefix = stg.prefix || 'e.';

  if (!message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/\s+/);
  const cmdName = args.shift()?.toLowerCase();
  if (!cmdName) return;

  const command = client.mCommands.get(cmdName);
  if (!command) return;

  // Block commands belonging to disabled modules
  if (command.category && command.category !== 'bot' && stg.modules[command.category] === false) {
    return;
  }

  try {
    await command.execute(message, args, client);
  } catch (err) {
    console.error(`[MCMD_ERR] ${cmdName}:`, err);
    await message.reply('An error occurred while executing that command.').catch(() => {});
  }
}