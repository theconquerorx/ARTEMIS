// Main boot file for ARTEMIS — initializes databases, handlers, and Discord client
import {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
} from 'discord.js';
import 'dotenv/config';

// Load modular handlers and services (relative to src/)
import { cmdHandler } from './handlers/cmdHandler.js';
import { eventHandler } from './handlers/event.js';
import { interactionHandler } from './handlers/interactionHandler.js';
import { initDb } from './handlers/database.js';
import { getSettings } from './services/settingsService.js';

// Initialize Discord client with required intents and partials
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

// Initialize SQLite databases and fetch default prefix for this guild
client.db = await initDb(client);
const defaultStg = process.env.GUILD_ID ? getSettings(client, process.env.GUILD_ID) : null;
const prefix = defaultStg?.prefix || 'e.';

// Initialize command collections
client.commands = new Collection();
client.sCommands = new Collection();
client.mCommands = new Collection();

// Load command and event handlers before login
await cmdHandler(client, prefix);
await eventHandler(client);
await interactionHandler(client);

// Global process error handlers to keep the bot alive on unexpected errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('[ERR_R] Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[ERR_E] Uncaught Exception:', err);
});

// Authenticate with Discord API
client.login(process.env.LOGIN);

export { client };