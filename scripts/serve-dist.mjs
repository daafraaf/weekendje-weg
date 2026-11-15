// Serveert dist/web voor de Playwright-tests (poort uit PORT, standaard 4173).
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { maakStatisch } from './statisch.mjs';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'web');
createServer(maakStatisch(dir)).listen(Number(process.env.PORT) || 4173, '127.0.0.1');
