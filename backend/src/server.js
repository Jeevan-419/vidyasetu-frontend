const config = require('./config/env');
const { ensureSchema, pool } = require('./config/db');
const app = require('./app');

async function startServer() {
  try {
    await ensureSchema();
    console.log('Connected to PostgreSQL and verified schema successfully.');

    const server = app.listen(config.port, () => {
      console.log(`Vidyasetu Express backend running on http://localhost:${config.port}`);
    });

    const shutdown = async () => {
      console.log('Shutting down backend server...');
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start backend server:', err);
    process.exit(1);
  }
}

startServer();
