// Interaction manager — loads buttons.js, modals.js, and selects.js onto client.interactions
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const description = 'Loads centralized button, modal, and select menu handlers.';

export async function interactionHandler(client) {
  const base = path.join(__dirname, '../events/interactions');

  const [buttons, modals, selects] = await Promise.all([
    import(pathToFileURL(path.join(base, 'buttons.js')).href),
    import(pathToFileURL(path.join(base, 'modals.js')).href),
    import(pathToFileURL(path.join(base, 'selects.js')).href),
  ]);

  client.interactions = {
    buttons: buttons.execute,
    modals: modals.execute,
    selects: selects.execute,
  };

  console.log('[INT_LOAD] Loaded buttons, modals, and selects handlers.');
}