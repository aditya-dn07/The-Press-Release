import { createConnection } from 'node:net';

export async function checkRedis(url: URL) {
  await new Promise<void>((resolve, reject) => {
    const socket = createConnection({ host: url.hostname.replace(/^\[|\]$/g, ''), port: Number(url.port || 6379) });
    const timer = setTimeout(() => socket.destroy(new Error('Redis health check timed out')), 1200);
    let response = '';
    socket.on('connect', () => socket.write('*1\r\n$4\r\nPING\r\n'));
    socket.on('data', chunk => {
      response += chunk.toString('ascii');
      if (response === '+PONG\r\n') { resolve(); socket.destroy(); }
      else if (!'+PONG\r\n'.startsWith(response)) socket.destroy(new Error('Invalid Redis health response'));
    });
    socket.on('error', reject);
    socket.on('close', () => { clearTimeout(timer); reject(new Error('Redis disconnected')); });
  });
}
