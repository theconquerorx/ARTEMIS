// Centralized modal handler — routes all modal submissions across ARTEMIS
import { PermissionFlagsBits, MessageFlags } from 'discord.js';
import { updateSetting } from '../../services/settingsService.js';
import { buildMainMenuContainer } from '../../commands/slash/bot/config.js';

export async function execute(interaction, client) {
  const { customId: id, guildId } = interaction;

  // --- Config Modals (cfg_modal_) ---
  if (id.startsWith('cfg_modal_')) {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: 'Administrator permission is required to modify configuration.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (id === 'cfg_modal_prefix') {
      const newPrefix = interaction.fields.getTextInputValue('prefix_input').trim();
      updateSetting(client, guildId, 'prefix', newPrefix);
      return interaction.update({
        components: [buildMainMenuContainer(client, guildId)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (id === 'cfg_modal_embed') {
      const color = interaction.fields.getTextInputValue('color_input').trim();
      const footerText = interaction.fields.getTextInputValue('footer_text_input').trim();
      const footerIcon = interaction.fields.getTextInputValue('footer_icon_input').trim();

      const validHex = /^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#5865F2';
      updateSetting(client, guildId, 'embed_color', validHex);
      updateSetting(client, guildId, 'footer_text', footerText);
      updateSetting(client, guildId, 'footer_icon', footerIcon);

      return interaction.update({
        components: [buildMainMenuContainer(client, guildId)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  }

  // Add future modal groups below
}