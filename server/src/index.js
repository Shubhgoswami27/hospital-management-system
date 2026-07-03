import { createServer } from 'http';
import app from './app.js';
import { config } from './config/env.js';
import { initSocket } from '../../socket/index.js';

const httpServer = createServer(app);
const io = initSocket(httpServer);

app.set('io', io);

httpServer.listen(config.port, () => {
  console.log(`HMS Server running on http://localhost:${config.port}`);
  console.log(`Environment: ${config.nodeEnv}`);
});
