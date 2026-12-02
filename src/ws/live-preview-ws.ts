import crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import type { DocumentService } from '../domain/document-service.ts';
import type { CanvasBlock, PreviewDeltaEvent } from '../domain/types.ts';
import { RealtimePreviewRenderer } from '../neighbors/preview-server.ts';
import { ApiError } from '../utils/errors.ts';
import { generateUUIDv7, isValidUUID } from '../utils/uuidv7.ts';

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const HEARTBEAT_INTERVAL_MS = 30_000;

/**
 * Codifica un mensaje de texto UTF-8 en una trama WebSocket RFC 6455 (servidor -> cliente, sin máscara).
 */
export function encodeWsTextFrame(text: string): Buffer {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;

  let header: Buffer;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81; // FIN + Opcode 0x1 (Text)
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }

  return Buffer.concat([header, payload]);
}

export function encodeWsControlFrame(opcode: number, payload: Buffer = Buffer.alloc(0)): Buffer {
  const header = Buffer.from([0x80 | (opcode & 0x0f), payload.length & 0x7f]);
  return Buffer.concat([header, payload]);
}

/**
 * Decodifica tramas WebSocket RFC 6455 entrantes desde el buffer del socket.
 */
function parseWsFrames(buffer: Buffer): {
  frames: Array<{ opcode: number; payload: Buffer }>;
  remaining: Buffer;
} {
  const frames: Array<{ opcode: number; payload: Buffer }> = [];
  let offset = 0;

  while (offset + 2 <= buffer.length) {
    const byte0 = buffer[offset];
    const byte1 = buffer[offset + 1];
    const opcode = byte0 & 0x0f;
    const isMasked = (byte1 & 0x80) !== 0;
    let payloadLen = byte1 & 0x7f;
    let headerLen = 2;

    if (payloadLen === 126) {
      if (offset + 4 > buffer.length) break;
      payloadLen = buffer.readUInt16BE(offset + 2);
      headerLen = 4;
    } else if (payloadLen === 127) {
      if (offset + 10 > buffer.length) break;
      payloadLen = Number(buffer.readBigUInt64BE(offset + 2));
      headerLen = 10;
    }

    const maskLen = isMasked ? 4 : 0;
    const totalFrameLen = headerLen + maskLen + payloadLen;
    if (offset + totalFrameLen > buffer.length) break;

    const payloadStart = offset + headerLen + maskLen;
    const rawPayload = Buffer.from(buffer.subarray(payloadStart, payloadStart + payloadLen));

    if (isMasked) {
      const maskKey = buffer.subarray(offset + headerLen, offset + headerLen + 4);
      for (let i = 0; i < rawPayload.length; i++) {
        rawPayload[i] ^= maskKey[i & 3];
      }
    }

    frames.push({ opcode, payload: rawPayload });
    offset += totalFrameLen;
  }

  return {
    frames,
    remaining: buffer.subarray(offset),
  };
}

/**
 * Endpoint 8: GET /api/v1/documents/{document_id}/live-preview
 * Maneja el Upgrade HTTP 101 Switching Protocols a WebSocket Bidireccional.
 */
export function handleLivePreviewUpgrade(
  req: IncomingMessage,
  socket: Duplex,
  documentId: string,
  documentService: DocumentService
): void {
  try {
    // Validar existencia e invariantes (404 si no existe, 409 si ARCHIVADO o PUBLICADO con allow_published_edit=false)
    const baseDoc = documentService.validateForLivePreview(documentId);

    const wsKey = req.headers['sec-websocket-key'];
    if (!wsKey || typeof wsKey !== 'string') {
      const body = JSON.stringify({
        error: 'BAD_REQUEST',
        message: 'Cabecera Sec-WebSocket-Key ausente para Upgrade a WebSocket.',
      });
      socket.write(
        `HTTP/1.1 400 Bad Request\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(body)}\r\nConnection: close\r\n\r\n${body}`
      );
      socket.destroy();
      return;
    }

    const acceptKey = crypto
      .createHash('sha1')
      .update(wsKey + WS_GUID)
      .digest('base64');

    const sessionId = generateUUIDv7();

    // Responder 101 Switching Protocols
    const handshakeHeaders = [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${acceptKey}`,
      `X-Preview-Session-Id: ${sessionId}`,
      '\r\n',
    ].join('\r\n');

    socket.write(handshakeHeaders);

    // Enviar instantánea inicial renderizada al conectar
    const initialRendered = RealtimePreviewRenderer.renderDocumentPreview(sessionId, baseDoc);
    socket.write(encodeWsTextFrame(JSON.stringify(initialRendered)));

    // Latido (heartbeat) cada 30s según especificación operativa
    const heartbeatTimer = setInterval(() => {
      if (socket.destroyed || !socket.writable) {
        clearInterval(heartbeatTimer);
        return;
      }
      try {
        socket.write(encodeWsControlFrame(0x9, Buffer.from('hb'))); // Ping frame
      } catch {
        clearInterval(heartbeatTimer);
      }
    }, HEARTBEAT_INTERVAL_MS);
    heartbeatTimer.unref?.();

    let recvBuffer: Buffer = Buffer.alloc(0);

    socket.on('data', (chunk: Buffer) => {
      recvBuffer = Buffer.concat([recvBuffer, chunk]);
      const { frames, remaining } = parseWsFrames(recvBuffer);
      recvBuffer = remaining;

      for (const frame of frames) {
        if (frame.opcode === 0x8) {
          // Close frame
          clearInterval(heartbeatTimer);
          if (socket.writable) {
            socket.write(encodeWsControlFrame(0x8));
            socket.end();
          }
          return;
        }

        if (frame.opcode === 0x9) {
          // Ping -> Pong
          if (socket.writable) {
            socket.write(encodeWsControlFrame(0x0a, frame.payload));
          }
          continue;
        }

        if (frame.opcode === 0x1) {
          // Text frame: { session_id, delta_canvas_blocks[], delta_metadata_values?{} }
          try {
            const rawText = frame.payload.toString('utf8');
            const event = JSON.parse(rawText) as PreviewDeltaEvent;
            const activeSessionId =
              typeof event.session_id === 'string' && isValidUUID(event.session_id)
                ? event.session_id
                : sessionId;

            // Refrescar documento base actual por si cambió de título/slug
            const latestDoc = documentService.validateForLivePreview(documentId);

            const mergedBlocks: CanvasBlock[] | undefined = Array.isArray(event.delta_canvas_blocks)
              ? event.delta_canvas_blocks.map((b, idx) => ({
                  block_id:
                    typeof b.block_id === 'string' && isValidUUID(b.block_id)
                      ? b.block_id
                      : generateUUIDv7(),
                  block_type: (b.block_type || 'PARAGRAPH') as CanvasBlock['block_type'],
                  order_index: typeof b.order_index === 'number' ? b.order_index : idx + 1,
                  content_payload: (b.content_payload as Record<string, unknown>) ?? {},
                  ...(b.style_config ? { style_config: b.style_config as Record<string, unknown> } : {}),
                }))
              : undefined;

            const renderedEvent = RealtimePreviewRenderer.renderDocumentPreview(
              activeSessionId,
              latestDoc,
              mergedBlocks,
              event.delta_metadata_values
            );

            if (socket.writable) {
              socket.write(encodeWsTextFrame(JSON.stringify(renderedEvent)));
            }
          } catch (parseErr) {
            const errPayload = {
              session_id: sessionId,
              error: 'INVALID_DELTA_PAYLOAD',
              message: parseErr instanceof Error ? parseErr.message : 'Formato JSON inválido en evento delta.',
              sync_timestamp: new Date().toISOString(),
            };
            if (socket.writable) {
              socket.write(encodeWsTextFrame(JSON.stringify(errPayload)));
            }
          }
        }
      }
    });

    socket.on('close', () => clearInterval(heartbeatTimer));
    socket.on('error', () => clearInterval(heartbeatTimer));
  } catch (err) {
    const statusCode = err instanceof ApiError ? err.statusCode : 500;
    const errorCode = err instanceof ApiError ? err.errorCode : 'INTERNAL_ERROR';
    const message = err instanceof Error ? err.message : 'Error al abrir canal de previsualización.';
    const statusText =
      statusCode === 409 ? 'Conflict' : statusCode === 404 ? 'Not Found' : 'Internal Server Error';
    const body = JSON.stringify({ error: errorCode, message });

    socket.write(
      `HTTP/1.1 ${statusCode} ${statusText}\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(body)}\r\nConnection: close\r\n\r\n${body}`
    );
    socket.destroy();
  }
}
