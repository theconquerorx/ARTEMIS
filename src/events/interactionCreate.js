// Interaction router — dispatches slash commands, buttons, modals, and select menus
import { Events, MessageFlags } from 'discord.js';
import { getSettings } from '../services/settingsService.js';

export const name = Events.InteractionCreate;
export const once = false;
export const description = 'Routes incoming slash commands and component interactions.';

export async function execute(interaction, client) {
  try {
    // 1. Slash commands
    if (interaction.isChatInputCommand()) {
      const command = client.sCommands.get(interaction.commandName);
      if (!command) return;

      if (interaction.guildId && command.category && command.category !== 'bot') {
        const stg = getSettings(client, interaction.guildId);
        if (stg.modules[command.category] === false) {
          return interaction.reply({
            content: `The **${command.category}** module is currently disabled on this server.`,
            flags: MessageFlags.Ephemeral,
          });
        }
      }

      await command.execute(interaction, client);
      return;
    }

    // 2. Centralized component routers
    if (interaction.isButton()) {
      return await client.interactions?.buttons?.(interaction, client);
    }

    if (interaction.isModalSubmit()) {
      return await client.interactions?.modals?.(interaction, client);
    }

    if (interaction.isAnySelectMenu()) {
      return await client.interactions?.selects?.(interaction, client);
    }
  } catch (err) {
    console.error('[INTERACTION_ERR]', err);
    const payload = {
      content: 'An error occurred while processing this interaction.',
      flags: MessageFlags.Ephemeral,
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(payload).catch(() => {});
    } else {
      await interaction.reply(payload).catch(() => {});
    }
  }
}
