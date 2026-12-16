// Ready event — runs once after Discord connection succeeds
import { Events, ActivityType } from 'discord.js';
import { registerSlashCommands } from '../handlers/register.js';

export const name = Events.ClientReady;
export const once = true;
export const description = 'Handles bot startup presence rotation and slash command syncing.';

export async function execute(client) {
  console.log(`[CONNECTION] ${client.user.tag} connected to Discord API.`);

  // Rotating status messages
  const presence = [
    '👑 | ARTEMIS Bot.',
    "What's Up?",
    'Manages the server.',
    'ARTEMIS is goated.',
    'Best utility bot!',
  ];
  let index = 0;

  // Set initial presence immediately, then rotate every 10 seconds
  const updatePresence = () => {
    client.user.setPresence({
      activities: [
        {
          name: presence[index],
          type: ActivityType.Listening,
        },
      ],
      status: 'online',
    });
    index = (index + 1) % presence.length;
  };

  updatePresence();
  setInterval(updatePresence, 10000);
}