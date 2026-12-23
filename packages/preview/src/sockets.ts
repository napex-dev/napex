// The push channel to open pages: a WebSocket that only the server writes to (event streams would use up a browser's six connections per server after three tabs).

import { createHash } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';

export interface Sockets {
  accept(req: IncomingMessage, socket: Duplex): void;
  send(message: unknown): void;
  close(): void;
}

/** One unmasked text frame, as a server sends it. */
function frame(text: string): Buffer {
  const data = Buffer.from(text);
  const head = data.length < 126 ? Buffer.from([0x81, data.length]) : data.length < 65536 ? Buffer.from([0x81, 126, data.length >> 8, data.length & 255]) : Buffer.alloc(10);
  if (data.length >= 65536) {
    head[0] = 0x81;
    head[1] = 127;
    head.writeBigUInt64BE(BigInt(data.length), 2);
  }
  return Buffer.concat([head, data]);
}

export function sockets(): Sockets {
  const open = new Set<Duplex>();
  return {
    accept(req, socket) {
      const key = req.headers['sec-websocket-key'];
      if (!key) return void socket.destroy();
      const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
      socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
      open.add(socket);
      const gone = () => void (open.delete(socket), socket.destroy());
      // A page sends nothing but the close frame (opcode 8) as it leaves.
      socket.on('data', (data: Buffer) => {
        if ((data[0]! & 0x0f) === 8) gone();
      });
      socket.on('error', gone);
      socket.on('close', gone);
      socket.on('end', gone);
    },
    send(message) {
      const data = frame(JSON.stringify(message));
      for (const socket of open) socket.write(data);
    },
    close() {
      for (const socket of open) socket.destroy();
      open.clear();
    },
  };
}
