// Config command — Components V2 UI builders and /config slash command execution
import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  RoleSelectMenuBuilder,
  ChannelType,
  MessageFlags,
} from 'discord.js';
import {
  MODULE_DEFINITIONS,
  getSettings,
  getChannels,
  getRoles,
} from '../../../services/settingsService.js';
import { cmdHandler } from '../../../handlers/cmdHandler.js';
import { registerSlashCommands } from '../../../handlers/register.js';

export const description = 'Interactive Components V2 configuration dashboard.';

export const data = new SlashCommandBuilder()
  .setName('config')
  .setDescription('Manage ARTEMIS\'s configs.')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .addSubcommand((sub) =>
    sub
      .setName('menu')
      .setDescription('Open config dashboard.'),
  )
  .addSubcommand((sub) =>
    sub
      .setName('modules')
      .setDescription('Open modules toggle panel.'),
  )
  .addSubcommand((sub) =>
    sub
      .setName('sync')
      .setDescription('Reload or re-sync commands.'),
  );

function parseHexColor(hex) {
  const clean = (hex || '#5865F2').replace('#', '');
  const parsed = Number.parseInt(clean, 16);
  return Number.isNaN(parsed) ? 0x5865f2 : parsed;
}

export function buildMainMenuContainer(client, guildId) {
  const stg = getSettings(client, guildId);
  const ch = getChannels(client, guildId);
  const rl = getRoles(client, guildId);

  const fmtCh = (id) => (id ? `<#${id}>` : '`Not set`');
  const fmtRl = (id) => (id ? `<@&${id}>` : '`Not set`');

  return new ContainerBuilder()
    .setAccentColor(parseHexColor(stg.embed_color))
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        '## Configuration Panel\nEdit bot configurations.',
      ),
    )
    .addSeparatorComponents(new SeparatorBuilder())
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `**Command Prefix**\nCurrent prefix for message commands: \`${stg.prefix}\``,
          ),
        )
        .setButtonAccessory(
          new ButtonBuilder()
            .setCustomId('cfg_edit_prefix')
            .setLabel('Edit')
            .setStyle(ButtonStyle.Secondary),
        ),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `**Embed Branding**\nColor: \`${stg.embed_color}\` • Footer: \`${stg.footer_text}\`${stg.footer_icon ? ' • Icon: `Set`' : ''}`,
          ),
        )
        .setButtonAccessory(
          new ButtonBuilder()
            .setCustomId('cfg_edit_embed')
            .setLabel('Edit')
            .setStyle(ButtonStyle.Secondary),
        ),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `**Channels**\nMod Logs: ${fmtCh(ch.mod_log_channel)} • Ticket Logs: ${fmtCh(ch.ticket_log_channel)}\nTicket Category: ${fmtCh(ch.ticket_category_id)} • Verify: ${fmtCh(ch.verify_channel_id)}`,
          ),
        )
        .setButtonAccessory(
          new ButtonBuilder()
            .setCustomId('cfg_open_channels')
            .setLabel('Configure')
            .setStyle(ButtonStyle.Secondary),
        ),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `**Roles**\nStaff: ${fmtRl(rl.staff_role_id)} • Mod: ${fmtRl(rl.mod_role_id)}\nVerified: ${fmtRl(rl.verified_role_id)} • Unverified: ${fmtRl(rl.unverified_role_id)}`,
          ),
        )
        .setButtonAccessory(
          new ButtonBuilder()
            .setCustomId('cfg_open_roles')
            .setLabel('Configure')
            .setStyle(ButtonStyle.Secondary),
        ),
    )
    .addSeparatorComponents(new SeparatorBuilder())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('cfg_mod_first')
          .setLabel('Modules Panel')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('cfg_sync_now')
          .setLabel('Sync Commands')
          .setStyle(ButtonStyle.Success),
      ),
    );
}

export function buildModulesContainer(client, guildId, page = 0) {
  const stg = getSettings(client, guildId);
  const entries = Object.entries(MODULE_DEFINITIONS);
  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(entries.length / pageSize));
  const safePage = Math.min(Math.max(0, page), totalPages - 1);
  const slice = entries.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const container = new ContainerBuilder()
    .setAccentColor(parseHexColor(stg.embed_color))
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        '## Module Settings\nToggle bot modules on or off. Slash commands auto-sync on every change.',
      ),
    )
    .addSeparatorComponents(new SeparatorBuilder());

  for (const [key, meta] of slice) {
    const isEnabled = Boolean(stg.modules[key]);
    container.addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`**${meta.label}**\n${meta.description}`),
        )
        .setButtonAccessory(
          new ButtonBuilder()
            .setCustomId(`cfg_toggle_${key}_${safePage}`)
            .setLabel(isEnabled ? 'On' : 'Off')
            .setStyle(isEnabled ? ButtonStyle.Success : ButtonStyle.Secondary)
            .setDisabled(Boolean(meta.locked)),
        ),
    );
  }

  return container
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`Page ${safePage + 1} of ${totalPages}`),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('cfg_mod_first')
          .setLabel('<<')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(safePage === 0),
        new ButtonBuilder()
          .setCustomId(`cfg_mod_prev_${safePage}`)
          .setLabel('<')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(safePage === 0),
        new ButtonBuilder()
          .setCustomId('cfg_back_main')
          .setLabel('≡')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(`cfg_mod_next_${safePage}`)
          .setLabel('>')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(safePage >= totalPages - 1),
        new ButtonBuilder()
          .setCustomId('cfg_mod_last')
          .setLabel('>>')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(safePage >= totalPages - 1),
      ),
    );
}

export function buildChannelsContainer(client, guildId) {
  const stg = getSettings(client, guildId);
  return new ContainerBuilder()
    .setAccentColor(parseHexColor(stg.embed_color))
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('## Channel Configuration\nSelect channels below to update your server bindings.'),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId('cfg_sel_ch_mod_log_channel')
          .setPlaceholder('Select Moderation Log Channel')
          .setChannelTypes(ChannelType.GuildText),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId('cfg_sel_ch_ticket_log_channel')
          .setPlaceholder('Select Ticket Log Channel')
          .setChannelTypes(ChannelType.GuildText),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId('cfg_sel_ch_ticket_category_id')
          .setPlaceholder('Select Ticket Category')
          .setChannelTypes(ChannelType.GuildCategory),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId('cfg_sel_ch_verify_channel_id')
          .setPlaceholder('Select Verification Channel')
          .setChannelTypes(ChannelType.GuildText),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('cfg_back_main')
          .setLabel('Back to Menu')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}

export function buildRolesContainer(client, guildId) {
  const stg = getSettings(client, guildId);
  return new ContainerBuilder()
    .setAccentColor(parseHexColor(stg.embed_color))
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('## Role Configuration\nSelect roles below to update permissions and verification.'),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId('cfg_sel_rl_staff_role_id')
          .setPlaceholder('Select Staff Role'),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId('cfg_sel_rl_mod_role_id')
          .setPlaceholder('Select Moderator Role'),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId('cfg_sel_rl_verified_role_id')
          .setPlaceholder('Select Verified Member Role'),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId('cfg_sel_rl_unverified_role_id')
          .setPlaceholder('Select Unverified Role'),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('cfg_back_main')
          .setLabel('Back to Menu')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}

export async function execute(interaction, client) {
  const sub = interaction.options.getSubcommand();
  const guildId = interaction.guildId;

  if (sub === 'menu') {
    return interaction.reply({
      components: [buildMainMenuContainer(client, guildId)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (sub === 'modules') {
    return interaction.reply({
      components: [buildModulesContainer(client, guildId, 0)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (sub === 'sync') {
    await interaction.deferReply();
    const stg = getSettings(client, guildId);
    client.sCommands.clear();
    client.mCommands.clear();
    client.commands.clear();
    await cmdHandler(client, stg.prefix);
    await registerSlashCommands(client);
    return interaction.editReply('Reloaded and synced commands.');
  }
}
