// Centralized button handler — routes all button clicks across ARTEMIS
import {
  PermissionFlagsBits,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  MessageFlags,
} from 'discord.js';
import {
  MODULE_DEFINITIONS,
  getSettings,
  toggleModule,
} from '../../services/settingsService.js';
import {
  buildMainMenuContainer,
  buildModulesContainer,
  buildChannelsContainer,
  buildRolesContainer,
} from '../../commands/slash/bot/config.js';
import { cmdHandler } from '../../handlers/cmdHandler.js';
import { registerSlashCommands } from '../../handlers/register.js';

export async function execute(interaction, client) {
  const { customId: id, guildId } = interaction;

  // --- Config Buttons (cfg_) ---
  if (id.startsWith('cfg_')) {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: 'Administrator permission is required to modify configuration.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (id === 'cfg_back_main') {
      return interaction.update({
        components: [buildMainMenuContainer(client, guildId)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (id === 'cfg_open_channels') {
      return interaction.update({
        components: [buildChannelsContainer(client, guildId)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (id === 'cfg_open_roles') {
      return interaction.update({
        components: [buildRolesContainer(client, guildId)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (id === 'cfg_mod_first' || id === 'cfg_mod_page_0') {
      return interaction.update({
        components: [buildModulesContainer(client, guildId, 0)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (id === 'cfg_mod_last') {
      const totalPages = Math.ceil(Object.keys(MODULE_DEFINITIONS).length / 5);
      return interaction.update({
        components: [buildModulesContainer(client, guildId, totalPages - 1)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (id.startsWith('cfg_mod_prev_')) {
      const current = Number.parseInt(id.replace('cfg_mod_prev_', ''), 10) || 0;
      return interaction.update({
        components: [buildModulesContainer(client, guildId, Math.max(0, current - 1))],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (id.startsWith('cfg_mod_next_')) {
      const current = Number.parseInt(id.replace('cfg_mod_next_', ''), 10) || 0;
      return interaction.update({
        components: [buildModulesContainer(client, guildId, current + 1)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (id.startsWith('cfg_toggle_')) {
      const rest = id.replace('cfg_toggle_', '');
      const lastUnderscore = rest.lastIndexOf('_');
      const moduleKey = rest.slice(0, lastUnderscore);
      const page = Number.parseInt(rest.slice(lastUnderscore + 1), 10) || 0;

      toggleModule(client, guildId, moduleKey);
      await interaction.update({
        components: [buildModulesContainer(client, guildId, page)],
        flags: MessageFlags.IsComponentsV2,
      });
      await registerSlashCommands(client);
      return;
    }

    if (id === 'cfg_sync_now') {
      const stg = getSettings(client, guildId);
      client.sCommands.clear();
      client.mCommands.clear();
      client.commands.clear();
      await cmdHandler(client, stg.prefix);
      await registerSlashCommands(client);
      return interaction.reply({
        content: 'Commands reloaded and synced with Discord.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (id === 'cfg_edit_prefix') {
      const stg = getSettings(client, guildId);
      const modal = new ModalBuilder()
        .setCustomId('cfg_modal_prefix')
        .setTitle('Edit Command Prefix')
        .addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId('prefix_input')
              .setLabel('New Prefix (max 5 chars)')
              .setStyle(TextInputStyle.Short)
              .setMaxLength(5)
              .setValue(stg.prefix)
              .setRequired(true),
          ),
        );
      return interaction.showModal(modal);
    }

    if (id === 'cfg_edit_embed') {
      const stg = getSettings(client, guildId);
      const modal = new ModalBuilder()
        .setCustomId('cfg_modal_embed')
        .setTitle('Edit Embed Branding')
        .addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId('color_input')
              .setLabel('Hex Color (e.g. #5865F2)')
              .setStyle(TextInputStyle.Short)
              .setMaxLength(7)
              .setValue(stg.embed_color)
              .setRequired(true),
          ),
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId('footer_text_input')
              .setLabel('Footer Text')
              .setStyle(TextInputStyle.Short)
              .setMaxLength(100)
              .setValue(stg.footer_text)
              .setRequired(true),
          ),
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId('footer_icon_input')
              .setLabel('Footer Icon URL (optional)')
              .setStyle(TextInputStyle.Short)
              .setValue(stg.footer_icon || '')
              .setRequired(false),
          ),
        );
      return interaction.showModal(modal);
    }
  }

  // Add future button groups below (e.g., if (id.startsWith('ticket_')) { ... })
}