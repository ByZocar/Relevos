import { cp } from 'node:fs/promises';
const destino = process.argv[2] || 'dist/nativo';
await cp('web', destino, { recursive: true });
process.argv[2] = destino;
await import('./offline.mjs');
