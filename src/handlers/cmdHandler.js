// Command handler — dynamically loads message (prefix) and slash commands into client collections
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Recreate __dirname for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const description = 'Recursively loads message (msg/) and slash (slash/) commands into client collections.';

// Helper function to recursively collect all .js files inside a directory
function getFiles(dir) {
  let files = [];
  if (!fs.existsSync(dir)) return files;

  for (const entry of fs.readdirSync(dir)) {
    const fullPath = path.join(dir, entry);

    if (fs.statSync(fullPath).isDirectory()) {
      files = files.concat(getFiles(fullPath));
    } else if (entry.endsWith('.js')) {
      files.push(fullPath);
    }
  }

  return files;
}

export async function cmdHandler(client, prefix) {
  // Ensure command collections exist on client
  client.commands = client.commands || new Map();
  client.mCommands = client.mCommands || new Map();
  client.sCommands = client.sCommands || new Map();

  let mCount = 0;
  let sCount = 0;

  // 1. Load message (prefix) commands from src/commands/msg
  const mBase = path.join(__dirname, '../commands/msg');
  const mFiles = getFiles(mBase);

  for (const file of mFiles) {
    let command;
    try {
      // Convert file path to file:// URL for cross-platform ESM dynamic import
      command = await import(pathToFileURL(file).href);
    } catch (err) {
      console.error(`[H_MCMD_ERR] ${file}`, err);
      continue;
    }

    if (!command.name || !command.execute) {
      console.warn(`[H_MCMD_WARN] ${file} missing "name" or "execute". Skipping.`);
      continue;
    }

    // Tag command with its parent folder category and fallback description
    const category = path.basename(path.dirname(file));
    const cmdObj = {
      ...command,
      description: command.description || 'No description provided.',
      category,
      type: 'message',
    };

    client.mCommands.set(cmdObj.name, cmdObj);
    client.commands.set(cmdObj.name, cmdObj);
    mCount++;
  }

  // 2. Load slash commands from src/commands/slash/<category>
  const sBase = path.join(__dirname, '../commands/slash');
  const sFiles = getFiles(sBase);

  for (const file of sFiles) {
    let command;
    try {
      command = await import(pathToFileURL(file).href);
    } catch (err) {
      console.error(`[H_SCMD_ERR] ${file}`, err);
      continue;
    }

    if (!command?.data || !command?.execute) {
      console.warn(`[H_SCMD_WARN] ${file} missing "data" or "execute". Skipping.`);
      continue;
    }

    // Tag command with its parent folder category and description
    const category = path.basename(path.dirname(file));
    const cmdObj = {
      ...command,
      description: command.data.description || command.description || 'No description provided.',
      category,
      type: 'slash',
    };

    client.sCommands.set(cmdObj.data.name, cmdObj);
    client.commands.set(cmdObj.data.name, cmdObj);
    sCount++;
  }

  console.log(`[MCMD_LIST] Message commands loaded - ${mCount}`);
  console.log(`[SCMD_LIST] Slash commands loaded - ${sCount}`);
  console.log(`[CMD_LIST_T] Total commands loaded - ${mCount + sCount}`);
}