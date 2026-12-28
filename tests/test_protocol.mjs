import test from 'node:test';
import assert from 'node:assert/strict';
import P from '../protocol.js';

const hex = value => new Uint8Array(Buffer.from(value, 'hex'));
const join = (...parts) => new Uint8Array(parts.flatMap(p => [...p]));
// Shared wire vectors from the firmware host tests (prod_crc32 / user_prod_send_response).
const request = hex('c33c014334120200010116f8b59d0d0a');
const reply = hex('c33d0143341200080001010001785634125fc450be0d0a');
const edge = hex('c33d014400000008000201cdab78563412fb1710e50d0a');
const telemetry = join([0xaa, 0x55], new Uint8Array(24), [80, 1, 13, 10]);
const commands = frames => frames.map(f => f.cmd);

test('CRC32 IEEE and three little-endian firmware vectors', () => {
  assert.equal(P.crc32(Buffer.from('123456789')), 0xcbf43926);
  assert.equal(P.crc32([]), 0);
  for (const f of [request, reply, edge]) {
    assert.equal(P.crc32(f.subarray(2, -6)), Buffer.from(f).readUInt32LE(f.length - 6));
  }
});

test('0x43 enter, renew, leave, status and default mute', () => {
  assert.deepEqual(P.mode(0x1234, 1), request);
  for (const mode of [0, 1, 2]) for (const flags of [0, 1]) {
    assert.deepEqual(P.decode(P.mode(65535, mode, flags)), {
      cmd: 67, seq: 65535, mode, flags, payload: Uint8Array.of(mode, flags)
    });
  }
  assert.throws(() => P.mode(0, 3), RangeError);
  assert.throws(() => P.mode(0, 1, 2), RangeError);
  assert.throws(() => P.mode(65536, 0), RangeError);
});

test('0x43 reply, nonzero status, mask, protocol version and timestamp', () => {
  assert.deepEqual(P.encode(67, 0x1234, [1, 1, 0, 1, 120, 86, 52, 18], 0), reply);
  assert.deepEqual(P.decode(reply), { cmd: 67, seq: 0x1234, status: 0,
    payload: reply.slice(9, 17), active: 1, flags: 1, mask: 0, protoVer: 1, deviceMs: 0x12345678 });
  assert.equal(P.decode(P.encode(67, 1, [], 2)).status, 2);
  assert.equal(P.decode(P.encode(67, 1, [0, 0, 3, 1, 0, 0, 0, 0], 0)).mask, 3);
});

test('0x44 key edges, unsigned sequence and device time rollover', () => {
  assert.deepEqual(P.decode(edge), { cmd: 68, seq: 0, status: 0, payload: edge.slice(9, 17),
    keyId: 2, edge: 1, edgeSeq: 0xabcd, deviceMs: 0x12345678 });
  for (const b of [0, 255]) {
    const released = P.decode(P.encode(68, 0, [1, 0, b, b, b, b, b, b], 0));
    assert.equal(released.edge, 0);
    assert.equal(released.edgeSeq, b ? 65535 : 0);
    assert.equal(released.deviceMs, b ? 0xffffffff : 0);
  }
});

test('reject every single-bit wire corruption and malformed lengths', () => {
  for (const f of [request, reply, edge]) {
    for (let i = 0; i < f.length * 8; i++) {
      const bad = f.slice();
      bad[i >> 3] ^= 1 << (i % 8);
      assert.equal(P.decode(bad), null);
    }
    assert.equal(P.decode(f.subarray(0, -1)), null);
    assert.equal(P.decode(join(f, [0])), null);
  }
  assert.throws(() => P.encode(67, 0, new Uint8Array(257)), RangeError);
});

test('reject malformed game payloads even with valid CRC', () => {
  for (const bad of [[0], [3, 1], [1, 4], [1, 0, 0]]) assert.equal(P.decode(P.encode(67, 0, bad)), null);
  for (const bad of [[], [1, 1, 0, 0, 1, 2, 3, 4], [1, 1, 4, 1, 1, 2, 3, 4]]) {
    assert.equal(P.decode(P.encode(67, 0, bad, 0)), null);
  }
  for (const bad of [[], [0, 0, 0, 0, 0, 0, 0, 0], [1, 2, 0, 0, 0, 0, 0, 0]]) {
    assert.equal(P.decode(P.encode(68, 0, bad, 0)), null);
  }
  for (const [seq, status] of [[1, 0], [0, 1], [0, undefined]]) {
    assert.equal(P.decode(P.encode(68, seq, edge.slice(9, 17), status)), null);
  }
});

test('serial arbitrary splits, telemetry, echoed requests, logs and consecutive replies', () => {
  const stream = join([0, 0xc3], telemetry, request, Buffer.from('LOG\r\n'), reply, edge, telemetry);
  for (let step = 1; step <= stream.length; step++) {
    const parser = new P.SerialParser();
    const result = [];
    for (let i = 0; i < stream.length; i += step) result.push(...parser.push(stream.subarray(i, i + step)));
    assert.deepEqual(commands(result), [67, 68]);
  }
});

test('serial damaged CRC, truncated payload and bogus length never stall the next valid frame', () => {
  const parser = new P.SerialParser();
  const noisy = telemetry.slice();
  noisy.set([0xc3, 0x3d, 1, 68, 0, 0, 0, 239, 0], 3);
  const bad = edge.slice();
  bad[12] ^= 1;
  const prefix = join(noisy, bad, [0xc3, 0x3d, 1, 68, 0, 0, 0, 255, 255], edge.slice(0, 16));
  assert.deepEqual(parser.push(prefix), []);
  assert.deepEqual(commands(parser.push(join(reply, noisy, edge))), [67, 68]);
  assert.deepEqual(parser.push(new Uint8Array(65536).fill(0xc3)), []);
  assert.ok(parser.tail.length < 271);
});

test('clock midpoint, smoothing and AudioContext conversion', () => {
  const c = new P.Clock();
  assert.equal(c.toHost(5000, 124), 124);
  assert.equal(c.sync(5000, 100, 120), true);
  assert.equal(c.toHost(5002, 118), 112);
  assert.equal(c.toAudio(5002, 118, 1), 0.994);
  assert.equal(c.sync(10000, 5100, 5140), true);
  assert.equal(c.toHost(10002, 5143), 5114);
});

test('clock projects delayed and new edges on either side of uint32 wrap', () => {
  const c = new P.Clock();
  c.sync(0xfffffff0, 93, 107);
  assert.equal(c.toHost(2, 130), 118);
  assert.equal(c.sync(4, 113, 127), true);
  assert.equal(c.toHost(0xfffffffe, 128), 114);
  assert.equal(c.toHost(8, 130), 124);
});

test('clock rejects bad RTT, stale samples, invalid ticks and isolated jumps', () => {
  const c = new P.Clock();
  c.sync(50000, 1000, 1020);
  for (const s of [[1, 1100, 1099], [1, 1000, 1300], [NaN, 1010, 1020], [1, 1, 4], [0, 1100, 1120]]) {
    assert.equal(c.sync(...s), false);
  }
  assert.equal(c.toHost(50100, 1125), 1110);
  assert.equal(c.toHost(0, 1125), 1125);
  assert.equal(c.toHost(99999, 1125), 1125);
  assert.equal(c.sync(55000, 6000, 6020), true);
  assert.equal(c.toHost(55001, 6030), 6011);
});

test('clock only accepts a device reboot after two consistent samples', () => {
  const c = new P.Clock();
  c.sync(50000, 1000, 1020);
  assert.equal(c.sync(20, 6000, 6020), false);
  assert.equal(c.sync(5020, 11000, 11020), true);
  assert.equal(c.toHost(5021, 11030), 11011);
});

// v1.4.0 DEVICE_MODEL, DEVICE_HW and version.txt, with byte lengths.
const info = hex('c33d01343412001500010705055343414c452d31302e302e31312e342e304508de170d0a');
const keyEvent = hex('c33d013a000000020002027d844e930d0a');

test('0x34 READ_INFO sends an empty request and preserves error statuses', () => {
  assert.equal(P.READ_INFO, 0x34);
  assert.deepEqual(P.readInfo(0x1234), hex('c33c013434120000a874d44e0d0a'));
  assert.deepEqual(P.decode(P.readInfo(1)), { cmd: 0x34, seq: 1, payload: new Uint8Array() });
  assert.equal(P.decode(P.encode(0x34, 1, [0])), null);
  assert.equal(P.decode(P.encode(0x34, 1, [], 2)).status, 2);
});

test('0x34 READ_INFO parses production model, hardware, software and UTF-8 fields', () => {
  assert.deepEqual(P.decode(info), { cmd: 0x34, seq: 0x1234, status: 0, payload: info.slice(9, -6),
    ver: 1, model: 'SCALE-1', hw: '0.0.1', sw: '1.4.0' });
  const payload = join([1, 9, 1, 5], Buffer.from('Linea 秤A1.4.0'));
  assert.equal(P.decode(P.encode(0x34, 1, payload, 0)).model, 'Linea 秤');
});

test('0x34 READ_INFO rejects bad lengths, version, empty model, controls and broken UTF-8', () => {
  const good = info.slice(9, -6);
  for (const bad of [[], [1, 1], [1, 0, 0, 0], [1, 1, 0, 0, 32], [1, 1, 0, 0, 0],
    [1, 2, 1, 0, 0xe7, 0xa7, 0xa4], [1, 255, 0, 0], join([2], good.slice(1)),
    good.slice(0, -1), join(good, [0]), join([1, 21, 1, 1], Buffer.alloc(23, 65))]) {
    assert.equal(P.decodeInfo(bad), null);
    const f = P.decode(P.encode(0x34, 9, bad, 0));
    assert.equal(f.invalid, true);
    assert.equal(f.model, undefined);
    assert.equal(f.seq, 9);
  }
});

test('0x3A KEY_EVENT accepts clicks and long actions from K1 and K2', () => {
  assert.equal(P.KEY_EVENT, 0x3a);
  for (const keyId of [1, 2]) for (const action of [1, 2]) {
    const payload = Uint8Array.of(keyId, action);
    assert.deepEqual(P.decode(P.encode(0x3a, 0, payload, 0)),
      { cmd: 0x3a, seq: 0, status: 0, payload, keyId, action });
  }
});

test('0x3A KEY_EVENT rejects invalid key, action, length, sequence, status and direction', () => {
  for (const bad of [[], [1], [1, 1, 1], [0, 1], [3, 2], [1, 0], [2, 3]]) {
    assert.equal(P.decode(P.encode(0x3a, 0, bad, 0)), null);
  }
  for (const [seq, status] of [[1, 0], [0, 1], [0, undefined]]) {
    assert.equal(P.decode(P.encode(0x3a, seq, [1, 1], status)), null);
  }
});

test('USB preserves READ_INFO and repeated identical KEY_EVENT frames', () => {
  const frames = [info, keyEvent, keyEvent];
  const expected = frames.map(P.decode);
  assert.equal(expected[1].action, 2);
  assert.deepEqual(new P.SerialParser().push(join(telemetry, ...frames)), expected);
});

test('USB and BLE expose both firmware paths and shared helpers', () => {
  assert.deepEqual(Object.keys(P).sort(), [
    'READ_INFO', 'KEY_EVENT', 'MODE', 'EDGE', 'crc32', 'encode', 'mode', 'readInfo',
    'decodeInfo', 'decode', 'SerialParser', 'Clock', 'BLE', 'fragment', 'isTelemetry', 'BleParser'
  ].sort());
});

test('40 Hz serial telemetry cannot emit embedded events or stall either firmware path', () => {
  const unsupported = P.encode(P.MODE, 0x1234, [], 1);
  const packets = [reply, edge, unsupported, info, keyEvent];
  const stream = [], expected = [];
  for (let i = 0; i < 40; i++) {
    const weight = telemetry.slice();
    weight.set(i % 2 ? keyEvent : edge, 3);
    stream.push(weight);
    if (i % 8 === 0) {
      const frame = packets[i / 8];
      stream.push(frame);
      expected.push(P.decode(frame));
    }
  }
  const bytes = join(...stream);
  for (const step of [1, 2, 7, 20, 29, 30, 31, 64, 256, bytes.length]) {
    const parser = new P.SerialParser(), actual = [];
    for (let i = 0; i < bytes.length; i += step) actual.push(...parser.push(bytes.subarray(i, i + step)));
    assert.deepEqual(commands(actual), commands(expected), 'read size ' + step);
    assert.deepEqual(actual, expected);
    assert.equal(parser.tail.length, 0);
  }
});

test('serial resynchronizes after a damaged weight frame and accepts maximum payloads', () => {
  const parser = new P.SerialParser();
  const full = P.encode(0x35, 65535, new Uint8Array(256).fill(0xaa), 0);
  const bytes = join(telemetry.slice(0, 12), edge, telemetry, full, keyEvent);
  const actual = [];
  for (let i = 0; i < bytes.length; i++) actual.push(...parser.push(new DataView(bytes.buffer, i, 1)));
  assert.deepEqual(actual, [edge, full, keyEvent].map(P.decode));
});

test('a short CR LF terminated packet and stray C3 cannot block the production fallback', () => {
  const parser = new P.SerialParser();
  const short = hex('aa55000102030d0ac3');
  const unsupported = P.encode(P.MODE, 7, [], 1);
  for (const f of [unsupported, info, keyEvent, keyEvent]) {
    assert.deepEqual(parser.push(short), []);
    assert.deepEqual(parser.push(f.slice(0, 8)), []);
    assert.deepEqual(parser.push(f.slice(8)), [P.decode(f)]);
  }
});

test('BLE allows both Linea advertisements and requests the production service', () => {
  const uuid = n => '7e1b000' + n + '-6d2a-4a9b-b3c1-5343414c4531';
  assert.deepEqual(P.BLE, { service: uuid(1), write: uuid(4), notify: uuid(5), options: {
    filters: [{ services: [uuid(1)] }, { namePrefix: 'LEBREW-Linea-' }], optionalServices: [uuid(1)]
  } });
});

test('BLE fragment encodes the final bit and limits packet, frame and index sizes', () => {
  assert.deepEqual(P.fragment([42], 2), [Uint8Array.of(0x80, 42)]);
  assert.deepEqual(P.fragment(reply), [join([0], reply.slice(0, 19)), join([0x81], reply.slice(19))]);
  const full = new Uint8Array(272);
  assert.deepEqual(P.fragment(full, 512), [join([0x80], full)]);
  assert.equal(P.fragment(full.slice(0, 128), 2).at(-1)[0], 255);
  for (const [len, size] of [[0, 20], [273, 20], [129, 2], [1, 1], [1, 0], [1, 3.5], [1, 513]]) {
    assert.throws(() => P.fragment(new Uint8Array(len), size), RangeError);
  }
});

test('BLE reassembles offset DataViews across MTUs and both firmware modes', () => {
  const parser = new P.BleParser();
  for (const size of [4, 20, 512]) for (const f of [reply, edge, info, keyEvent, P.encode(53, 1, new Uint8Array(256), 0)]) {
    for (const packet of P.fragment(f, size)) {
      const padded = join([0, 0, 0], packet, [0]);
      assert.deepEqual(parser.push(new DataView(padded.buffer, 3, packet.length)), packet[0] & 128 ? P.decode(f) : null);
    }
  }
});

test('BLE drops missing, out-of-order, truncated, oversized and expired fragments, then recovers', () => {
  const parser = new P.BleParser();
  const [a, b] = P.fragment(reply);
  for (const packet of [b, a, [2, 0], b, a, b.slice(0, -1), a, [1], b, [], a, join([1], new Uint8Array(254))]) {
    assert.equal(parser.push(packet), null);
  }
  assert.equal(parser.length, 0);
  assert.equal(parser.push(a, 100), null);
  assert.equal(parser.push(b, 2101), null);
  assert.equal(parser.push(a, 2200), null);
  assert.deepEqual(parser.push(b, 4200), P.decode(reply));
});

test('BLE delivers a telemetry snapshot after resetting the parser, never a key event', () => {
  const saved = [];
  const parser = new P.BleParser({ onTelemetry(frame) {
    assert.equal(parser.next, 0);
    assert.equal(parser.length, 0);
    saved.push(frame);
  } });
  const next = telemetry.slice();
  next.set(edge, 2);
  for (const f of [telemetry, next]) {
    assert.ok(P.isTelemetry(f));
    for (const packet of P.fragment(f)) assert.equal(parser.push(packet), null);
  }
  assert.deepEqual(saved, [telemetry, next]);
  assert.notEqual(saved[0].buffer, saved[1].buffer);
});

test('BLE silently ignores malformed telemetry, requests, unknown envelopes and bad CRC', () => {
  const parser = new P.BleParser({ onTelemetry: () => assert.fail('unexpected telemetry') });
  const corrupt = (f, i) => { const bad = f.slice(); bad[i] ^= 1; return bad; };
  for (const f of [telemetry.slice(0, -1), join(telemetry, [0]), ...[0, 1, 28, 29].map(i => corrupt(telemetry, i)),
    request, corrupt(reply, 0), corrupt(reply, 1), corrupt(reply, 12)]) {
    assert.equal(P.isTelemetry(f), false);
    for (const packet of P.fragment(f)) assert.equal(parser.push(packet), null);
  }
});
