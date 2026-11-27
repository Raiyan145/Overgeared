import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from 'discord.js';
import { CommandResponse, InteractiveButtonSpec } from '../game/types.ts';

function mapButtonStyle(style: InteractiveButtonSpec['style']): ButtonStyle {
  switch (style) {
    case 'primary':
      return ButtonStyle.Primary;
    case 'success':
      return ButtonStyle.Success;
    case 'danger':
      return ButtonStyle.Danger;
    default:
      return ButtonStyle.Secondary;
  }
}

export function encodeActionId(command: string, args?: Record<string, unknown>): string {
  const compact = JSON.stringify(args || {});
  const payload = `ae|${command}|${compact}`;
  return payload.slice(0, 100);
}

export function decodeActionId(customId: string): { command: string; args: Record<string, unknown> } | null {
  if (!customId.startsWith('ae|')) return null;
  const parts = customId.split('|');
  const command = parts[1] || '';
  try {
    const args = parts[2] ? JSON.parse(parts[2]) : {};
    return { command, args };
  } catch {
    return { command, args: {} };
  }
}

export function toDiscordReplyPayload(resp: CommandResponse) {
  const embed = new EmbedBuilder()
    .setTitle(resp.embed.title)
    .setColor(resp.embed.color)
    .setTimestamp();

  if (resp.embed.description) {
    embed.setDescription(resp.embed.description.slice(0, 4000));
  }
  if (resp.embed.fields && resp.embed.fields.length > 0) {
    embed.addFields(
      resp.embed.fields.slice(0, 20).map((f) => ({
        name: f.name.slice(0, 250),
        value: (f.value || '-').slice(0, 1000),
        inline: Boolean(f.inline),
      }))
    );
  }
  if (resp.embed.footer) {
    embed.setFooter({ text: resp.embed.footer.slice(0, 200) });
  }

  const components: Array<ActionRowBuilder<ButtonBuilder> | ActionRowBuilder<StringSelectMenuBuilder>> = [];

  if (resp.buttons && resp.buttons.length > 0) {
    const row = new ActionRowBuilder<ButtonBuilder>();
    for (const btn of resp.buttons.slice(0, 5)) {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(encodeActionId(btn.command, btn.args))
          .setLabel(btn.label.slice(0, 80))
          .setStyle(mapButtonStyle(btn.style))
          .setDisabled(Boolean(btn.disabled))
      );
    }
    components.push(row);
  }

  if (resp.selectMenu && resp.selectMenu.options.length > 0) {
    const menu = new StringSelectMenuBuilder()
      .setCustomId(`aesel|${resp.selectMenu.command}|${resp.selectMenu.argKey}`)
      .setPlaceholder(resp.selectMenu.placeholder.slice(0, 100))
      .addOptions(
        resp.selectMenu.options.slice(0, 25).map((opt) =>
          new StringSelectMenuOptionBuilder()
            .setLabel(opt.label.slice(0, 100))
            .setValue(opt.value.slice(0, 100))
            .setDescription((opt.description || 'Select').slice(0, 100))
        )
      );
    components.push(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu));
  }

  return {
    embeds: [embed],
    components,
    ephemeral: Boolean(resp.ephemeral),
  };
}
