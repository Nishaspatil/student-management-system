import dotenv from 'dotenv';
import { createApiApp } from './app.ts';
import { closeDatabase } from './database.ts';

dotenv.config();

const PORT = Number(process.env.BACKEND_PORT || process.env.PORT || 5000);
const HOST = process.env.HOST || '0.0.0.0';

const app = createApiApp();

const server = app.listen(PORT, HOST, () => {
  console.log(`Student Management API server listening on http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
