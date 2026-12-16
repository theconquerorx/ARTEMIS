// Event handler — dynamically loads and registers Discord client events from src/events/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Recreate __dirname for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const description = 'Reads event modules from src/events/ and registers once/on listeners on the Discord client.';

export async function eventHandler(client) {
  // Locate src/events directory
  const eventsPath = path.join(__dirname, '../events');
  if (!fs.existsSync(eventsPath)) {
    console.warn('[EV_WARN] src/events directory not found.');
    return;
  }

  const eventFiles = fs
    .readdirSync(eventsPath)
    .filter((file) => file.endsWith('.js'));

  let eventCount = 0;

  for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);

    // Dynamically import event module via file:// URL
    let imported;
    try {
      imported = await import(pathToFileURL(filePath).href);
    } catch (err) {
      console.error(`[EV_LOAD_ERR] Failed to load ${file}:`, err);
      continue;
    }

    // Support default-exported arrays of events or standard named exports
    const raw = imported.default ?? imported;
    const toRegister = Array.isArray(raw) ? raw : [raw];

    for (const event of toRegister) {
      // Validate required fields
      if (!event?.name || typeof event?.execute !== 'function') {
        console.warn(`[EV_MISSING_VAR] ${file} missing name/execute`);
        continue;
      }

      // Wrap execution to pass event args followed by client
      const handler = (...args) => event.execute(...args, client);

      // Register listener based on once flag
      if (event.once) {
        client.once(event.name, handler);
      } else {
        client.on(event.name, handler);
      }

      eventCount++;
    }
  }

  // Log total registered events
  console.log(`[EV_LOAD] ${eventCount} Events Loaded`);
}