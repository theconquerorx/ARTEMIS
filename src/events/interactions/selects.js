// Centralized select menu handler — routes all channel, role, user, and string selects
import { PermissionFlagsBits, MessageFlags } from 'discord.js';
import { setChannel, setRole } from '../../services/settingsService.js';
import {
  buildChannelsContainer,
  buildRolesContainer,
} from '../../commands/slash/bot/config.js';

export async function execute(interaction, client) {
  const { customId: id, guildId } = interaction;

  // --- Config Selects (cfg_sel_) ---
  if (id.startsWith('cfg_sel_')) {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: 'Administrator permission is required to modify configuration.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (interaction.isChannelSelectMenu() && id.startsWith('cfg_sel_ch_')) {
      const key = id.replace('cfg_sel_ch_', '');
      setChannel(client, guildId, key, interaction.values[0]);
      return interaction.update({
        components: [buildChannelsContainer(client, guildId)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (interaction.isRoleSelectMenu() && id.startsWith('cfg_sel_rl_')) {
      const key = id.replace('cfg_sel_rl_', '');
      setRole(client, guildId, key, interaction.values[0]);
      return interaction.update({
        components: [buildRolesContainer(client, guildId)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  }

  // Add future select menu groups below
}