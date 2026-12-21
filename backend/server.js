import path from 'node:path';
import { fileURLToPath } from 'node:url';
import app from './app.js';

// Export the app so hosting platforms that import this file (for example a
// serverless runtime) get the Express handler instead of a listening server.
export default app;

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const PORT = Number(process.env.PORT) || 5000;

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Auth API listening on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
}
