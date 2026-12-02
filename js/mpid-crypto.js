/**
 * Mattel MPID (MagicBullet / MagicWand) Crypto & Framing Engine
 * Ported directly from com.mcpp.mattel.mpidlibrary + libnative-lib.so
 * - P-256 (secp256r1) ECDH key agreement via Web Crypto API
 * - 100-round AES-128-CTR key derivation ("mattel" IV)
 * - CRC-8-CCITT (poly 0x07, init 0xFF)
 * - MPID packet framing (0x7E header + encrypted body + CRC8)
 * - FPMagicCommand framing (0xFE | len | payload | xor)
 */

const P256_P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn;
const P256_A = P256_P - 3n;
const P256_B = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn;
const P256_SQRT_EXP = (P256_P + 1n) >> 2n; // p === 3 (mod 4)

// CRC-8-CCITT (poly 0x07) lookup table matching libnative-lib.so @ 0x3eb60
const CRC8_TABLE = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let b = 0; b < 8; b++) {
    c = (c & 0x80) ? ((c << 1) ^ 0x07) & 0xff : (c << 1) & 0xff;
  }
  CRC8_TABLE[i] = c;
}

export function crc8(bytes, init = 0xff) {
  let crc = init & 0xff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC8_TABLE[(crc ^ bytes[i]) & 0xff];
  }
  return crc;
}

export function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(' ').toUpperCase();
}

export function toBcd(num) {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return 0xff;
  const n = Math.max(0, Math.min(99, Number(num)));
  return ((Math.floor(n / 10) & 0x0f) << 4) | (n % 10);
}

/**
 * Pack an array of 4-bit nibbles into bytes, matching FPBinaryManipulationKt.reduceLowNibbles
 */
export function reduceLowNibbles(arr) {
  const src = arr.length % 2 === 1 ? [0, ...arr] : [...arr];
  const out = new Uint8Array(src.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = ((src[i * 2] & 0x0f) << 4) | (src[i * 2 + 1] & 0x0f);
  }
  return out;
}

/**
 * Encode a 14-byte Lumalou DayRoutine payload matching FPLumaModel.encodeDayRoutineRequestBytes
 * timeStr: "HH:MM" or null (disabled)
 * taskIds: array of Task IDs (1..8) in order
 */
export function encodeDayRoutineBytes(timeStr, taskIds) {
  const bytes = [];
  if (!timeStr) {
    bytes.push(0xff, 0xff);
  } else {
    const [h, m] = timeStr.split(':').map(Number);
    bytes.push(toBcd(h), toBcd(m));
  }
  let step = 0;
  for (const taskId of taskIds.slice(0, 12)) {
    step++;
    bytes.push(((step << 4) & 0xf0) | (taskId & 0x0f));
  }
  while (bytes.length < 14) bytes.push(0x00);
  return new Uint8Array(bytes.slice(0, 14));
}

/**
 * Unpack Lumalou GLOBAL_STATE response (cmd 2) nibbles matching FPLumaModel.parseGlobalState
 * (High nibble first, then low nibble, matching pair.second then pair.first in Kotlin)
 */
export function parseLumaGlobalState(payload) {
  if (!payload || payload.length < 13) return null;
  const nibbles = [];
  for (let i = 0; i < payload.length; i++) {
    const b = payload[i] & 0xff;
    nibbles.push((b >> 4) & 0x0f); // high nibble first
    nibbles.push(b & 0x0f);        // low nibble second
  }
  return {
    operationMode: nibbles[0],
    activityState: nibbles[1],
    musicOn: nibbles[2] === 1,
    currentSong: (nibbles[3] << 4) | nibbles[4],
    volume: nibbles[5],
    durationId: nibbles[6],
    lightOn: nibbles[7] === 1,
    brightness: nibbles[8],
    lightColorId: nibbles[9],
    napTimeOn: nibbles[10] === 1,
    napDurationId: nibbles[11],
    r2rOn: nibbles[12] === 1,
    r2rAlarmOn: nibbles[13] === 1,
    clockOn: nibbles[16] === 1,
    clockBrightness: nibbles[17],
    clock24h: nibbles[18] === 1,
    routineMusicOn: nibbles[19] === 1,
    taskRewardSfxOn: nibbles[20] === 1,
    routineRewardSfxOn: nibbles[21] === 1,
    lightDurationId: nibbles[22],
    routineVolume: nibbles[23],
    routineModeOn: nibbles[24] === 1,
  };
}

function bytesToBigInt(bytes) {
  let val = 0n;
  for (let i = 0; i < bytes.length; i++) {
    val = (val << 8n) | BigInt(bytes[i]);
  }
  return val;
}

function bigIntToBytes(val, len = 32) {
  const out = new Uint8Array(len);
  let v = val;
  for (let i = len - 1; i >= 0; i--) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return out;
}

function modPow(base, exp, mod) {
  let res = 1n;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) res = (res * b) % mod;
    b = (b * b) % mod;
    e >>= 1n;
  }
  return res;
}

/**
 * Decompress a 33-byte SEC1 compressed P-256 public key into 65-byte uncompressed format.
 */
export function decompressP256PublicKey(compressed) {
  if (compressed.length !== 33 || (compressed[0] !== 0x02 && compressed[0] !== 0x03)) {
    throw new Error('Ongeldige gecomprimeerde P-256 publieke sleutel');
  }
  const x = bytesToBigInt(compressed.slice(1, 33));
  const rhs = (modPow(x, 3n, P256_P) + P256_A * x + P256_B) % P256_P;
  let y = modPow(rhs, P256_SQRT_EXP, P256_P);
  const isOdd = (y & 1n) === 1n;
  const wantOdd = compressed[0] === 0x03;
  if (isOdd !== wantOdd) {
    y = P256_P - y;
  }
  const out = new Uint8Array(65);
  out[0] = 0x04;
  out.set(bigIntToBytes(x, 32), 1);
  out.set(bigIntToBytes(y, 32), 33);
  return out;
}

/**
 * Compress a 65-byte uncompressed P-256 public key into 33-byte SEC1 compressed format.
 */
export function compressP256PublicKey(uncompressed) {
  if (uncompressed.length !== 65 || uncompressed[0] !== 0x04) {
    throw new Error('Ongeldige ongecomprimeerde P-256 publieke sleutel');
  }
  const out = new Uint8Array(33);
  out[0] = (uncompressed[64] & 1) ? 0x03 : 0x02;
  out.set(uncompressed.slice(1, 33), 1);
  return out;
}

/**
 * Parse MpidToken received from the FACTORY BLE characteristic.
 */
export function parseMpidToken(raw) {
  if (!raw || raw.length < 136) {
    throw new Error(`MPID token te kort (${raw ? raw.length : 0} bytes)`);
  }
  const protocolVersion = raw[0];
  const serialBytes = raw.slice(1, 25);
  const serial = new TextDecoder().decode(serialBytes);
  const publicKeyCompressed = raw.slice(25, 58);
  const keyId = (raw[65] << 16) | (raw[66] << 8) | raw[67];

  let saltOffset;
  if (protocolVersion === 1 && raw.length === 136) {
    saltOffset = 132;
  } else {
    saltOffset = raw.length - 4;
  }
  const remoteSalt = raw.slice(saltOffset, saltOffset + 4);

  return {
    protocolVersion,
    serial,
    apNumber: serial.slice(6, 16),
    itemNumber: serial.slice(18, 24),
    keyId,
    publicKeyCompressed,
    remoteSalt,
  };
}

async function aes128Ctr(keyBytes, ivBytes, dataBytes) {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes.slice(0, 16),
    { name: 'AES-CTR' },
    false,
    ['encrypt']
  );
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-CTR', counter: ivBytes, length: 32 },
    cryptoKey,
    dataBytes
  );
  return new Uint8Array(encrypted);
}

/**
 * MPID encrypted session matching MpidSession.java + libnative-lib.so
 */
export class MpidSession {
  constructor() {
    this.sessionKey = null; // 32 bytes (first 16 used for AES-128-CTR)
    this.remoteSalt = null; // 4 bytes
    this.localSalt = new Uint8Array(4);
    this.localPubCompressed = null;
    this.txMsgId = 1;
    this.ready = false;
    this.token = null;
  }

  /**
   * Initialize ECDH session from FACTORY token bytes.
   * Returns 37-byte [localPubCompressed(33) || localSalt(4)] to write to SESSION characteristic.
   */
  async startSession(factoryTokenBytes) {
    this.token = parseMpidToken(factoryTokenBytes);
    this.remoteSalt = this.token.remoteSalt;
    crypto.getRandomValues(this.localSalt);

    const keyPair = await crypto.subtle.generateKey(
      { name: 'ECDH', namedCurve: 'P-256' },
      true,
      ['deriveBits']
    );

    const localPubRaw = new Uint8Array(await crypto.subtle.exportKey('raw', keyPair.publicKey));
    this.localPubCompressed = compressP256PublicKey(localPubRaw);

    const peerPubUncompressed = decompressP256PublicKey(this.token.publicKeyCompressed);
    const peerPubKey = await crypto.subtle.importKey(
      'raw',
      peerPubUncompressed,
      { name: 'ECDH', namedCurve: 'P-256' },
      false,
      []
    );

    const sharedBits = await crypto.subtle.deriveBits(
      { name: 'ECDH', public: peerPubKey },
      keyPair.privateKey,
      256
    );
    let derived = new Uint8Array(sharedBits);

    // 100-round AES-128-CTR key derivation (mpid_encrypt_context @ 0x11200)
    const iv = new Uint8Array(16);
    iv.set([0x6d, 0x61, 0x74, 0x74, 0x65, 0x6c, 0x00], 9); // "mattel\0"
    for (let round = 0; round < 100; round++) {
      derived = await aes128Ctr(derived.slice(0, 16), iv, derived);
      // Increment 32-bit big-endian counter at iv[4..7]
      for (let i = 7; i >= 4; i--) {
        iv[i] = (iv[i] + 1) & 0xff;
        if (iv[i] !== 0) break;
      }
    }

    this.sessionKey = derived;
    this.ready = true;

    const handshake = new Uint8Array(37);
    handshake.set(this.localPubCompressed, 0);
    handshake.set(this.localSalt, 33);
    return handshake;
  }

  /**
   * Frame & encrypt an outgoing MPID packet (mpid_make_packet_generic @ 0x10e40)
   */
  async encryptPacket(bodyBytes) {
    if (!this.ready) throw new Error('MPID-sessie niet actief');
    const msgId = this.txMsgId++;
    const bodyLen = bodyBytes.length;
    const totalBodyLen = bodyLen > 0 ? bodyLen + 1 : 0;

    const header = new Uint8Array(8);
    header[0] = 0x7e;
    header[1] = (msgId >>> 24) & 0xff;
    header[2] = (msgId >>> 16) & 0xff;
    header[3] = (msgId >>> 8) & 0xff;
    header[4] = msgId & 0xff;
    header[5] = (totalBodyLen >>> 8) & 0xff;
    header[6] = totalBodyLen & 0xff;
    header[7] = crc8(header.subarray(0, 7), 0xff);

    if (bodyLen === 0) return header;

    const plain = new Uint8Array(totalBodyLen);
    plain.set(bodyBytes, 0);
    plain[bodyLen] = crc8(bodyBytes, 0xff);

    // TX IV verified against libnative-lib.so (mpid_make_packet_generic @ 0x10f88):
    // [msgId(4 BE), localSalt(4 @ 0x58), remoteSalt(4 @ 0x5c), 0, 0, 0, 0]
    const iv = new Uint8Array(16);
    iv.set(header.subarray(1, 5), 0);
    iv.set(this.localSalt, 4);
    iv.set(this.remoteSalt, 8);

    const cipher = await aes128Ctr(this.sessionKey, iv, plain);
    const packet = new Uint8Array(8 + cipher.length);
    packet.set(header, 0);
    packet.set(cipher, 8);
    return packet;
  }

  /**
   * Decrypt & validate an incoming MPID packet
   */
  async decryptPacket(packetBytes) {
    if (!this.ready || packetBytes.length < 8 || packetBytes[0] !== 0x7e) {
      return null;
    }
    if (crc8(packetBytes.subarray(0, 7), 0xff) !== packetBytes[7]) {
      return null;
    }
    const bodyLenWithCrc = (packetBytes[5] << 8) | packetBytes[6];
    if (bodyLenWithCrc === 0) return new Uint8Array(0);
    if (packetBytes.length < 8 + bodyLenWithCrc) return null;

    const iv = new Uint8Array(16);
    iv.set(packetBytes.subarray(1, 5), 0);
    iv.set(this.remoteSalt, 4);
    iv.set(this.localSalt, 8);

    const plain = await aes128Ctr(
      this.sessionKey,
      iv,
      packetBytes.subarray(8, 8 + bodyLenWithCrc)
    );
    const body = plain.subarray(0, bodyLenWithCrc - 1);
    const expectedCrc = plain[bodyLenWithCrc - 1];
    if (crc8(body, 0xff) !== expectedCrc) {
      return null;
    }
    return body;
  }
}

/**
 * FPMagicCommand framing: [0xFE, length, ...payload, xorChecksum]
 */
export function composeMagicCommand(payload) {
  const len = payload.length & 0xff;
  let xor = len;
  for (let i = 0; i < payload.length; i++) {
    xor ^= payload[i];
  }
  const out = new Uint8Array(payload.length + 3);
  out[0] = 0xfe;
  out[1] = len;
  out.set(payload, 2);
  out[payload.length + 2] = xor & 0xff;
  return out;
}

export function parseMagicResponse(bytes) {
  if (!bytes || bytes.length < 3 || bytes[0] !== 0xfe) return null;
  const len = bytes[1] & 0xff;
  if (bytes.length < len + 3) return null;
  let xor = 0;
  for (let i = 1; i <= len + 1; i++) xor ^= bytes[i];
  if ((xor & 0xff) !== bytes[len + 2]) return null;
  return bytes.slice(2, 2 + len);
}

/**
 * MagicBullet virtual service wrappers (GeneralService & SPIService)
 */
export const MagicBullet = {
  requestVersion: () => new Uint8Array([0x00, 0x02]),
  reboot: () => new Uint8Array([0x00, 0x03]),
  readBatteryVoltage: () => new Uint8Array([0x00, 0x04]),
  enableRx: () => new Uint8Array([0x01, 0x50, 0x01]),
  disableRx: () => new Uint8Array([0x01, 0x50, 0x00]),
  spiWrite: (magicCmdBytes) => {
    const wrapped = composeMagicCommand(magicCmdBytes);
    const out = new Uint8Array(2 + wrapped.length);
    out[0] = 0x01; // Service.SSI0
    out[1] = 0x10; // Command.WRITE (1 << 4) | addr 0
    out.set(wrapped, 2);
    return out;
  },
};
