import { client } from '../bot.js';
import { registerSlashCommands } from './register.js';

await registerSlashCommands(client);
