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
const P256_N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
const P256_A = P256_P - 3n;
const P256_B = 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn;
const P256_GX = 0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n;
const P256_GY = 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n;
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

// Pure-JS P-256 ECDH + AES-128-CTR fallback for WKWebView / non-secure contexts
const AES_SBOX = new Uint8Array([
  0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
  0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
  0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
  0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
  0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
  0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
  0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
  0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
  0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
  0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
  0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
  0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
  0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
  0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
  0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
  0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16,
]);
const AES_RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];

function aesExpandKey128(key) {
  const w = new Uint8Array(176);
  w.set(key.subarray(0, 16), 0);
  for (let i = 16; i < 176; i += 4) {
    let t0 = w[i - 4], t1 = w[i - 3], t2 = w[i - 2], t3 = w[i - 1];
    if ((i & 15) === 0) {
      const tmp = t0;
      t0 = AES_SBOX[t1] ^ AES_RCON[(i >> 4) - 1];
      t1 = AES_SBOX[t2];
      t2 = AES_SBOX[t3];
      t3 = AES_SBOX[tmp];
    }
    w[i] = w[i - 16] ^ t0;
    w[i + 1] = w[i - 15] ^ t1;
    w[i + 2] = w[i - 14] ^ t2;
    w[i + 3] = w[i - 13] ^ t3;
  }
  return w;
}

function xtime(a) {
  return ((a << 1) ^ ((a & 0x80) ? 0x1b : 0)) & 0xff;
}

function aesEncryptBlock(block, rk) {
  const s = new Uint8Array(16);
  for (let i = 0; i < 16; i++) s[i] = block[i] ^ rk[i];
  for (let round = 1; round <= 10; round++) {
    for (let i = 0; i < 16; i++) s[i] = AES_SBOX[s[i]];
    // ShiftRows
    let t = s[1]; s[1] = s[5]; s[5] = s[9]; s[9] = s[13]; s[13] = t;
    t = s[2]; s[2] = s[10]; s[10] = t; t = s[6]; s[6] = s[14]; s[14] = t;
    t = s[15]; s[15] = s[11]; s[11] = s[7]; s[7] = s[3]; s[3] = t;
    // MixColumns (rounds 1..9)
    if (round < 10) {
      for (let c = 0; c < 16; c += 4) {
        const a0 = s[c], a1 = s[c + 1], a2 = s[c + 2], a3 = s[c + 3];
        const u = a0 ^ a1 ^ a2 ^ a3;
        s[c] = a0 ^ u ^ xtime(a0 ^ a1);
        s[c + 1] = a1 ^ u ^ xtime(a1 ^ a2);
        s[c + 2] = a2 ^ u ^ xtime(a2 ^ a3);
        s[c + 3] = a3 ^ u ^ xtime(a3 ^ a0);
      }
    }
    const off = round * 16;
    for (let i = 0; i < 16; i++) s[i] ^= rk[off + i];
  }
  return s;
}

export function aes128CtrPure(keyBytes, ivBytes, dataBytes) {
  const rk = aesExpandKey128(keyBytes);
  const counter = new Uint8Array(ivBytes);
  const out = new Uint8Array(dataBytes.length);
  for (let offset = 0; offset < dataBytes.length; offset += 16) {
    const keystream = aesEncryptBlock(counter, rk);
    const n = Math.min(16, dataBytes.length - offset);
    for (let i = 0; i < n; i++) out[offset + i] = dataBytes[offset + i] ^ keystream[i];
    // Increment 32-bit big-endian counter in last 4 bytes (matching Web Crypto length: 32)
    for (let i = 15; i >= 12; i--) {
      counter[i] = (counter[i] + 1) & 0xff;
      if (counter[i] !== 0) break;
    }
  }
  return out;
}

function modP(x) {
  const r = x % P256_P;
  return r < 0n ? r + P256_P : r;
}

function modInvP(x) {
  return modPow(modP(x), P256_P - 2n, P256_P);
}

function p256PointAdd(P, Q) {
  if (!P) return Q;
  if (!Q) return P;
  const [x1, y1] = P;
  const [x2, y2] = Q;
  if (x1 === x2) {
    if (y1 !== y2 || y1 === 0n) return null;
    const lam = modP((3n * x1 * x1 + P256_A) * modInvP(2n * y1));
    const x3 = modP(lam * lam - 2n * x1);
    const y3 = modP(lam * (x1 - x3) - y1);
    return [x3, y3];
  }
  const lam = modP((y2 - y1) * modInvP(x2 - x1));
  const x3 = modP(lam * lam - x1 - x2);
  const y3 = modP(lam * (x1 - x3) - y1);
  return [x3, y3];
}

export function p256ScalarMul(k, point = [P256_GX, P256_GY]) {
  let result = null;
  let addend = point;
  let scalar = ((k % P256_N) + P256_N) % P256_N;
  while (scalar > 0n) {
    if (scalar & 1n) result = p256PointAdd(result, addend);
    addend = p256PointAdd(addend, addend);
    scalar >>= 1n;
  }
  return result;
}

async function aes128Ctr(keyBytes, ivBytes, dataBytes) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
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
  return aes128CtrPure(keyBytes, ivBytes, dataBytes);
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

    const peerPubUncompressed = decompressP256PublicKey(this.token.publicKeyCompressed);
    let derived;

    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const keyPair = await crypto.subtle.generateKey(
        { name: 'ECDH', namedCurve: 'P-256' },
        true,
        ['deriveBits']
      );

      const localPubRaw = new Uint8Array(await crypto.subtle.exportKey('raw', keyPair.publicKey));
      this.localPubCompressed = compressP256PublicKey(localPubRaw);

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
      derived = new Uint8Array(sharedBits);
    } else {
      const privBytes = new Uint8Array(32);
      crypto.getRandomValues(privBytes);
      const privScalar = (bytesToBigInt(privBytes) % (P256_N - 2n)) + 1n;
      const [pubX, pubY] = p256ScalarMul(privScalar);
      const localPubRaw = new Uint8Array(65);
      localPubRaw[0] = 0x04;
      localPubRaw.set(bigIntToBytes(pubX, 32), 1);
      localPubRaw.set(bigIntToBytes(pubY, 32), 33);
      this.localPubCompressed = compressP256PublicKey(localPubRaw);

      const peerX = bytesToBigInt(peerPubUncompressed.slice(1, 33));
      const peerY = bytesToBigInt(peerPubUncompressed.slice(33, 65));
      const [sharedX] = p256ScalarMul(privScalar, [peerX, peerY]);
      derived = bigIntToBytes(sharedX, 32);
    }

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
