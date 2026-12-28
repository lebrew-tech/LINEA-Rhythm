// LEBREW Linea production and Rhythm Pad v1. No browser device APIs or I/O here.
(function () {
  'use strict';

  const READ_INFO = 0x34, KEY_EVENT = 0x3a, MODE = 0x43, EDGE = 0x44;
  const MAX_PAYLOAD = 256;

  const MAX_BLE_FRAME = 272;
  const service = '7e1b0001-6d2a-4a9b-b3c1-5343414c4531';
  const BLE = {
    service,
    write: '7e1b0004-6d2a-4a9b-b3c1-5343414c4531',
    notify: '7e1b0005-6d2a-4a9b-b3c1-5343414c4531',
    // user_ble_advertise alternates the scale UUID and the complete name in the primary packet.
    options: {
      filters: [{ services: [service] }, { namePrefix: 'LEBREW-Linea-' }],
      optionalServices: [service]
    }
  };

  const uint = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  const bytes = data => ArrayBuffer.isView(data)
    ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
    : new Uint8Array(data);
  const view = data => new DataView(data.buffer, data.byteOffset, data.byteLength);

  function crc32(data) {
    let crc = 0xffffffff;
    for (const byte of bytes(data)) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return ~crc >>> 0;
  }

  function encode(cmd, seq, payload, status) {
    const response = status !== undefined;
    const data = bytes(payload);
    if (!uint(cmd, 255) || !uint(seq, 65535) || data.length > MAX_PAYLOAD ||
        (response && !uint(status, 255))) throw new RangeError('无效的 C3 帧参数');
    const start = response ? 9 : 8;
    const end = start + data.length;
    const frame = new Uint8Array(end + 6);
    const v = view(frame);
    frame.set([0xc3, response ? 0x3d : 0x3c, 1, cmd]);
    v.setUint16(4, seq, true);
    if (response) frame[6] = status;
    v.setUint16(start - 2, data.length, true);
    frame.set(data, start);
    v.setUint32(end, crc32(frame.subarray(2, end)), true);
    frame.set([13, 10], end + 4);
    return frame;
  }

  function mode(seq, mode, flags = 1) {
    if (!uint(mode, 2) || !uint(flags, 1)) throw new RangeError('无效的手柄模式或标志');
    return encode(MODE, seq, [mode, flags]);
  }

  const readInfo = seq => encode(READ_INFO, seq, []);
  function decodeInfo(data) {
    const payload = bytes(data);
    const [ver, m, h, s] = payload;
    // prod_build_info_payload limits each field to 20 bytes, not characters.
    if (ver !== 1 || !m || Math.max(m, h, s) > 20 || payload.length !== 4 + m + h + s) return null;
    const utf8 = new TextDecoder('utf-8', { fatal: true });
    try {
      const model = utf8.decode(payload.subarray(4, 4 + m));
      const hw = utf8.decode(payload.subarray(4 + m, 4 + m + h));
      const sw = utf8.decode(payload.subarray(4 + m + h));
      if (!model.trim() || /[\p{Cc}\p{Cf}]/u.test(model + hw + sw)) return null;
      return { ver, model, hw, sw };
    } catch {
      return null;
    }
  }

  function decode(data) {
    const frame = bytes(data);
    const response = frame[1] === 0x3d;
    const start = response ? 9 : 8;
    const end = frame.length - 6;
    if (end < start || end - start > MAX_PAYLOAD || frame[0] !== 0xc3 ||
        (!response && frame[1] !== 0x3c) || frame[2] !== 1 ||
        frame[end + 4] !== 13 || frame[end + 5] !== 10) return null;
    const v = view(frame);
    if (v.getUint16(start - 2, true) !== end - start ||
        v.getUint32(end, true) !== crc32(frame.subarray(2, end))) return null;
    const cmd = frame[3], seq = v.getUint16(4, true);
    const payload = frame.slice(start, end);
    const result = { cmd, seq, payload };
    if (response) result.status = frame[6];
    if (cmd === READ_INFO && !response) return payload.length ? null : result;
    if (cmd === READ_INFO && result.status === 0) {
      // Keep the sequence so the caller can reject a malformed reply immediately.
      const info = decodeInfo(payload);
      return info ? { ...result, ...info } : { ...result, invalid: true };
    }
    if (cmd === KEY_EVENT) {
      const [keyId, action] = payload;
      if (seq !== 0 || result.status !== 0 || payload.length !== 2 ||
          (keyId !== 1 && keyId !== 2) || (action !== 1 && action !== 2)) return null;
      return { ...result, keyId, action };
    }
    if (cmd === MODE && !response) {
      const [mode, flags] = payload;
      if (payload.length !== 2 || mode > 2 || flags > 1) return null;
      return { ...result, mode, flags };
    }
    if (cmd === MODE && result.status === 0) {
      const [active, flags, mask, protoVer] = payload;
      if (payload.length !== 8 || active > 1 || flags > 1 || mask > 3 || protoVer !== 1) return null;
      return { ...result, active, flags, mask, protoVer, deviceMs: v.getUint32(start + 4, true) };
    }
    if (cmd === EDGE) {
      const [keyId, edge] = payload;
      if (seq !== 0 || result.status !== 0 || payload.length !== 8 ||
          (keyId !== 1 && keyId !== 2) || edge > 1) return null;
      return { ...result, keyId, edge, edgeSeq: v.getUint16(start + 2, true),
        deviceMs: v.getUint32(start + 4, true) };
    }
    return result;
  }

  // ATT MTU 23 leaves 20 bytes per write, including the one-byte Prod header.
  function fragment(frame, packetBytes = 20) {
    const data = bytes(frame);
    const size = packetBytes - 1;
    if (!uint(packetBytes, 512) || size < 1 || !data.length ||
        data.length > MAX_BLE_FRAME || data.length > 128 * size) {
      throw new RangeError('无效的蓝牙分片长度');
    }
    const packets = [];
    for (let pos = 0; pos < data.length; pos += size) {
      const piece = data.subarray(pos, pos + size);
      const packet = new Uint8Array(piece.length + 1);
      packet[0] = (packets.length & 0x7f) | (pos + size >= data.length ? 0x80 : 0);
      packet.set(piece, 1);
      packets.push(packet);
    }
    return packets;
  }

  function isTelemetry(data) {
    const b = bytes(data);
    return b.length === 30 && b[0] === 0xaa && b[1] === 0x55 && b[28] === 13 && b[29] === 10;
  }

  class BleParser {
    constructor({ onTelemetry } = {}) {
      this.onTelemetry = onTelemetry;
    }

    frame = new Uint8Array(MAX_BLE_FRAME);
    next = 0;
    length = 0;
    lastMs = 0;

    push(chunk, now = performance.now()) {
      const packet = bytes(chunk);
      const index = packet[0] & 0x7f;
      if (!index) this.next = this.length = 0;
      if (packet.length < 2 || index !== this.next || (index && now - this.lastMs > 2000) ||
          this.length + packet.length - 1 > this.frame.length) {
        this.next = this.length = 0;
        return null;
      }
      this.frame.set(packet.subarray(1), this.length);
      this.length += packet.length - 1;
      this.next++;
      this.lastMs = now;
      if (!(packet[0] & 0x80)) return null;
      const frame = this.frame.subarray(0, this.length);
      this.next = this.length = 0;
      if (isTelemetry(frame)) {
        this.onTelemetry?.(frame.slice());
        return null;
      }
      return frame[0] === 0xc3 && frame[1] === 0x3d ? decode(frame) : null;
    }
  }

  class SerialParser {
    tail = new Uint8Array();

    push(chunk) {
      const data = bytes(chunk);
      const buf = new Uint8Array(this.tail.length + data.length);
      buf.set(this.tail);
      buf.set(data, this.tail.length);
      const frames = [];
      let pending = buf.length;
      for (let i = 0; i < buf.length; i++) {
        // Weight data can itself look like a valid key event. Wait for the 30-byte
        // envelope before inspecting its contents, even across USB reads.
        if (buf[i] === 0xaa && (i + 1 === buf.length || buf[i + 1] === 0x55)) {
          if (i + 30 > buf.length) {
            // Recover if a short packet already ended before the next C3 header.
            const cr = buf.indexOf(13, i + 2);
            if (cr >= 0 && buf[cr + 1] === 10 && buf[cr + 2] === 0xc3) {
              i = cr + 1;
              continue;
            }
            pending = Math.min(pending, i);
            break;
          }
          if (buf[i + 28] === 13 && buf[i + 29] === 10) {
            i += 29;
            continue;
          }
        }
        if (buf[i] !== 0xc3) continue;
        if (i + 1 < buf.length && buf[i + 1] !== 0x3d) continue;
        if (i + 2 < buf.length && buf[i + 2] !== 1) continue;
        const len = buf[i + 7] | (buf[i + 8] << 8);
        if (len > MAX_PAYLOAD) continue;
        const end = i + 15 + len;
        if (end > buf.length) {
          pending = Math.min(pending, i);
          continue;
        }
        const parsed = decode(buf.subarray(i, end));
        if (!parsed) continue;
        frames.push(parsed);
        pending = buf.length;
        i = end - 1;
      }
      this.tail = buf.slice(pending);
      return frames;
    }
  }

  // Signed uint32 subtraction unwraps adjacent ticks across the 49.7-day rollover.
  const project = (point, tick) => point.host + ((tick - point.tick) | 0);
  class Clock {
    sync(tick, sentMs, recvMs) {
      const rtt = recvMs - sentMs;
      if (!uint(tick, 0xffffffff) || !Number.isFinite(rtt) || rtt < 0 || rtt > 250) return false;
      const host = sentMs + rtt / 2;
      const sample = { tick, host };
      if (this.anchor) {
        if (host <= this.lastSync) return false;
        const prediction = project(this.anchor, tick);
        const error = host - prediction;
        if (Math.abs(error) <= 120) {
          sample.host = prediction + error * 0.2;
        } else if (!this.candidate || host <= this.candidate.host ||
                   Math.abs(host - project(this.candidate, tick)) > 25) {
          // Require two agreeing samples before accepting a reboot/clock step.
          this.candidate = sample;
          return false;
        }
      }
      this.anchor = sample;
      this.lastSync = host;
      this.candidate = null;
      return true;
    }

    toHost(tick, recvMs) {
      if (!this.anchor || !uint(tick, 0xffffffff)) return recvMs;
      const time = project(this.anchor, tick);
      return time < recvMs - 250 ? recvMs : Math.min(time, recvMs);
    }

    toAudio(tick, recvMs, audioSeconds) {
      return audioSeconds + (this.toHost(tick, recvMs) - recvMs) / 1000;
    }
  }

  const api = { READ_INFO, KEY_EVENT, MODE, EDGE, crc32, encode, mode, readInfo, decodeInfo,
    decode, SerialParser, Clock, BLE, fragment, isTelemetry, BleParser };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.RhythmProtocol = api;
})();
