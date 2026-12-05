// Loads engine/answers.js (the same file the web app uses) on the server, for /api/ask and WhatsApp.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ctx = vm.createContext({});
vm.runInContext(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'engine', 'answers.js'), 'utf8'), ctx, { filename: 'answers.js' });
export const answers = ctx.PF_ANSWERS;
