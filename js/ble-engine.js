/**
 * Fisher-Price Smart Connect Web Bluetooth Engine
 * Supports:
 * - MagicBullet (Lumalou GLD09, Sleepytime Bunny GMN58) with verified MPID P-256 ECDH + AES-128-CTR
 * - MagicWand (Deluxe Soother / Whisper GHP38) with MPID handshake
 * - Classic Smart Connect (E2BCFFF0-...) service discovery
 * - Sequential GATT write queue (prevents Chrome "GATT operation already in progress")
 * - Virtual / Demo mode for all 16 official devices
 */

import { DEVICE_CATALOG } from './devices-catalog.js';
import {
  MpidSession,
  MagicBullet,
  parseMagicResponse,
  toHex,
} from './mpid-crypto.js';

const MAGIC_BULLET_UUIDS = {
  service: '4cea0001-c678-4202-b5d3-712dbb5e5b14',
  tx: '4cea0002-c678-4202-b5d3-712dbb5e5b14',
  rx: '4cea0003-c678-4202-b5d3-712dbb5e5b14',
  factory: '4cea0004-c678-4202-b5d3-712dbb5e5b14',
  session: '4cea0005-c678-4202-b5d3-712dbb5e5b14',
};

const MAGIC_WAND_UUIDS = {
  service: 'add60001-50dc-4344-98b2-f171d65cd5bd',
  tx: 'add60002-50dc-4344-98b2-f171d65cd5bd',
  rx: 'add60003-50dc-4344-98b2-f171d65cd5bd',
  factory: 'add60004-50dc-4344-98b2-f171d65cd5bd',
  session: 'add60005-50dc-4344-98b2-f171d65cd5bd',
};

const MATTEL_COMPANY_ID = 0x03b6; // Manufacturer ID "B603" from FPConnectPeripheralType.java

export class SmartConnectBLE extends EventTarget {
  constructor() {
    super();
    this.device = null;
    this.server = null;
    this.mode = 'demo'; // 'ble' | 'demo'
    this.activeCatalogDevice = DEVICE_CATALOG[0];
    this.mpidSession = null;
    this.chars = {};
    this.logs = [];
    this.rxBuffer = new Uint8Array(0);
    this._writeChain = Promise.resolve();
  }

  static isSupported() {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  log(direction, label, bytes = null) {
    const entry = {
      ts: new Date().toLocaleTimeString('nl-NL', { hour12: false }),
      direction, // 'tx' | 'rx' | 'info' | 'warn'
      label,
      hex: bytes ? toHex(bytes) : '',
    };
    this.logs.unshift(entry);
    if (this.logs.length > 100) this.logs.pop();
    this.dispatchEvent(new CustomEvent('log', { detail: entry }));
  }

  _enqueueWrite(fn) {
    this._writeChain = this._writeChain.then(fn, fn);
    return this._writeChain;
  }

  async _writeChar(char, data, preferWithoutResponse = false) {
    if (preferWithoutResponse && char.properties?.writeWithoutResponse && typeof char.writeValueWithoutResponse === 'function') {
      await char.writeValueWithoutResponse(data);
    } else if (char.properties?.write && typeof char.writeValueWithResponse === 'function') {
      await char.writeValueWithResponse(data);
    } else {
      await char.writeValue(data);
    }
  }

  /**
   * Open Chrome/Edge Web Bluetooth chooser filtered to Mattel manufacturer ID (0x03B6)
   * and all Fisher-Price Smart Connect service UUIDs.
   * Set acceptAll=true as a fallback if a device does not advertise its service UUID or company ID.
   */
  async connectHardware(acceptAll = false) {
    if (!SmartConnectBLE.isSupported()) {
      throw new Error('Web Bluetooth wordt niet ondersteund in deze browser. Gebruik Google Chrome of Microsoft Edge.');
    }

    const uniqueServices = [...new Set(DEVICE_CATALOG.map((d) => d.serviceUuid))];
    this.log('info', acceptAll
      ? 'BLE scan (alle apparaten) starten...'
      : `BLE scan starten voor Mattel (0x03B6) & ${uniqueServices.length} Smart Connect services...`);

    const requestOptions = acceptAll
      ? { acceptAllDevices: true, optionalServices: uniqueServices }
      : {
          filters: [
            { manufacturerData: [{ companyIdentifier: MATTEL_COMPANY_ID }] },
            ...uniqueServices.map((s) => ({ services: [s] })),
          ],
          optionalServices: uniqueServices,
        };

    const device = await navigator.bluetooth.requestDevice(requestOptions);

    this.device = device;
    device.addEventListener('gattserverdisconnected', () => {
      this.log('warn', `Verbinding verbroken met ${device.name || 'apparaat'}`);
      this.mode = 'demo';
      this.server = null;
      this.mpidSession = null;
      this.rxBuffer = new Uint8Array(0);
      this.dispatchEvent(new CustomEvent('status', { detail: { connected: false, mode: 'demo' } }));
    });

    this.log('info', `Verbinden met ${device.name || device.id}...`);
    this.server = await device.gatt.connect();
    const services = await this.server.getPrimaryServices();
    const discoveredUuids = services.map((s) => s.uuid.toLowerCase());
    this.log('info', `Gevonden services: ${discoveredUuids.join(', ')}`);

    let matched = DEVICE_CATALOG.find((d) => discoveredUuids.includes(d.serviceUuid.toLowerCase()));
    if (!matched) {
      throw new Error('Geen Fisher-Price Smart Connect BLE-service gevonden op dit apparaat.');
    }

    if (matched.protocol === 'magic-bullet' || matched.protocol === 'magic-wand') {
      matched = await this._initMagicConnection(matched);
    } else {
      await this._initClassicConnection(matched);
    }

    this.activeCatalogDevice = matched;
    this.mode = 'ble';
    this.dispatchEvent(new CustomEvent('status', {
      detail: { connected: true, mode: 'ble', device: matched, bleName: device.name || matched.name.nl },
    }));

    // Request initial live state from MagicBullet device (Lumalou / Bunny)
    if (matched.protocol === 'magic-bullet') {
      await this.sendMagicBulletCommand(52, [], 'SEND_PAIRING_COMPLETE');
      await this.sendMagicBulletCommand(83, [], 'REQUEST_GLOBAL_STATE');
      await this.sendMagicBulletCommand(49, [], 'REQUEST_CURRENT_DATE');
    }

    return matched;
  }

  async _initMagicConnection(catalogDevice) {
    const uuids = catalogDevice.protocol === 'magic-wand' ? MAGIC_WAND_UUIDS : MAGIC_BULLET_UUIDS;
    const service = await this.server.getPrimaryService(uuids.service);
    this.chars = {
      tx: await service.getCharacteristic(uuids.tx),
      rx: await service.getCharacteristic(uuids.rx),
      factory: await service.getCharacteristic(uuids.factory),
      session: await service.getCharacteristic(uuids.session),
    };

    // Enable RX notifications before handshake
    await this.chars.rx.startNotifications();
    this.chars.rx.addEventListener('characteristicvaluechanged', async (ev) => {
      const chunk = new Uint8Array(ev.target.value.buffer);
      await this._handleMagicRx(chunk);
    });

    // Read FACTORY MPID token and perform verified P-256 ECDH + 100-round AES-128-CTR handshake
    const factoryView = await this.chars.factory.readValue();
    const factoryBytes = new Uint8Array(factoryView.buffer);
    this.log('rx', `FACTORY token (${factoryBytes.length} bytes)`, factoryBytes.slice(0, 24));

    this.mpidSession = new MpidSession();
    const handshake = await this.mpidSession.startSession(factoryBytes);

    // Match exact MagicBullet device via APN (Lumalou 1102184718 vs Bunny 1102237336)
    if (this.mpidSession.token?.apNumber) {
      const byApn = DEVICE_CATALOG.find((d) => d.apn === this.mpidSession.token.apNumber);
      if (byApn) {
        catalogDevice = byApn;
      }
      this.log('info', `MPID OK — APN: ${this.mpidSession.token.apNumber}, Serial: ${this.mpidSession.token.serial}`);
    }

    // Write 37-byte [compressedPubKey(33) || localSalt(4)] to SESSION characteristic
    await this._enqueueWrite(async () => {
      await this._writeChar(this.chars.session, handshake, false);
    });
    this.log('tx', 'MPID ECDH PubKey + Salt → SESSION (37B)', handshake);

    if (catalogDevice.protocol === 'magic-bullet') {
      await this._sendMagicEncrypted(MagicBullet.requestVersion(), 'REQUEST_VERSION', true);
      await this._sendMagicEncrypted(MagicBullet.readBatteryVoltage(), 'READ_BATTERY_VOLTAGE', true);
      await this._sendMagicEncrypted(MagicBullet.enableRx(), 'ENABLE_SPI_RX', true);
    }

    return catalogDevice;
  }

  async _initClassicConnection(catalogDevice) {
    const service = await this.server.getPrimaryService(catalogDevice.serviceUuid);
    const characteristics = await service.getCharacteristics();
    this.chars = {};
    for (const c of characteristics) {
      const short = c.uuid.slice(4, 8).toLowerCase();
      if (short === 'fff1') this.chars.state = c;
      if (short === 'fff2') this.chars.stateUpdate = c;
      if (short === 'fff4') this.chars.infraUpdate = c;
      if (short === 'fff5') this.chars.infraState = c;
    }
    this.log('info', `Classic GATT verbonden (${Object.keys(this.chars).join(', ')})`);
    if (this.chars.infraState) {
      const val = await this.chars.infraState.readValue();
      this.log('rx', 'Infrastructure state', new Uint8Array(val.buffer));
    }
  }

  async _handleMagicRx(chunk) {
    const combined = new Uint8Array(this.rxBuffer.length + chunk.length);
    combined.set(this.rxBuffer, 0);
    combined.set(chunk, this.rxBuffer.length);
    this.rxBuffer = combined;

    while (this.rxBuffer.length >= 8) {
      // Sync to 0x7E framing byte
      const syncIdx = this.rxBuffer.indexOf(0x7e);
      if (syncIdx === -1) {
        this.rxBuffer = new Uint8Array(0);
        return;
      }
      if (syncIdx > 0) {
        this.rxBuffer = this.rxBuffer.slice(syncIdx);
      }
      if (this.rxBuffer.length < 8) return;

      const expectedTotal = 8 + ((this.rxBuffer[5] << 8) | this.rxBuffer[6]);
      if (expectedTotal > 530) {
        this.rxBuffer = this.rxBuffer.slice(1);
        continue;
      }
      if (this.rxBuffer.length < expectedTotal) return;

      const packet = this.rxBuffer.slice(0, expectedTotal);
      this.rxBuffer = this.rxBuffer.slice(expectedTotal);
      try {
        const decrypted = await this.mpidSession.decryptPacket(packet);
        if (decrypted) {
          this.log('rx', `MPID ontvangen (${decrypted.length}B)`, decrypted);
          if (decrypted[0] === 0x00 && decrypted.length >= 2) {
            // GeneralService response: 0=VERSION, 2=BATTERY_VOLTAGE (4B LE int mV)
            const reportId = decrypted[1];
            const payload = decrypted.slice(2);
            if (reportId === 0) {
              const version = new TextDecoder().decode(payload).replace(/\0+$/, '');
              this.dispatchEvent(new CustomEvent('device-info', { detail: { version } }));
            } else if (reportId === 2 && payload.length >= 4) {
              const mv = new DataView(payload.buffer, payload.byteOffset, 4).getInt32(0, true);
              this.dispatchEvent(new CustomEvent('device-info', { detail: { batteryMv: mv } }));
            }
          } else if (decrypted[0] === 0x01 && decrypted.length > 2) {
            const inner = parseMagicResponse(decrypted.slice(2));
            if (inner && inner.length > 0) {
              this.dispatchEvent(new CustomEvent('magic-response', { detail: inner }));
            }
          }
        }
      } catch (err) {
        this.log('warn', `Decrypt fout: ${err.message}`);
      }
    }
  }

  async _sendMagicEncrypted(rawBody, label, forceBle = false) {
    const canSend = (forceBle || this.mode === 'ble') && this.mpidSession?.ready && this.chars.tx;
    if (!canSend) {
      this.log('tx', `[DEMO] ${label}`, rawBody);
      return;
    }
    const packet = await this.mpidSession.encryptPacket(rawBody);
    await this._enqueueWrite(async () => {
      // Split into 20-byte chunks for broad BLE MTU compatibility
      for (let offset = 0; offset < packet.length; offset += 20) {
        const slice = packet.slice(offset, offset + 20);
        await this._writeChar(this.chars.tx, slice, true);
      }
    });
    this.log('tx', `${label} (${packet.length}B)`, rawBody);
  }

  async sendMagicBulletCommand(cmdByte, payload = [], label = '') {
    const inner = new Uint8Array([cmdByte & 0xff, ...payload]);
    const framed = MagicBullet.spiWrite(inner);
    await this._sendMagicEncrypted(framed, label || `CMD 0x${cmdByte.toString(16)}`);
  }

  async rebootMagicDevice() {
    await this._sendMagicEncrypted(MagicBullet.reboot(), 'GENERAL_REBOOT');
  }

  async requestMagicDiagnostics() {
    await this._sendMagicEncrypted(MagicBullet.requestVersion(), 'REQUEST_VERSION');
    await this._sendMagicEncrypted(MagicBullet.readBatteryVoltage(), 'READ_BATTERY_VOLTAGE');
  }

  async sendMagicWandCommand(cmdShort, payload = [], label = '') {
    const inner = new Uint8Array([(cmdShort >> 8) & 0xff, cmdShort & 0xff, ...payload]);
    if (this.mode !== 'ble' || !this.mpidSession?.ready || !this.chars.tx) {
      this.log('tx', `[DEMO] ${label || `MW 0x${cmdShort.toString(16)}`}`, inner);
      return;
    }
    await this._sendMagicEncrypted(inner, label || `MW 0x${cmdShort.toString(16)}`);
  }

  async sendClassicAttribute(commandId, value, label = '') {
    const frame = new Uint8Array([commandId & 0xff, value & 0xff]);
    this.log('tx', `${this.mode === 'ble' ? '' : '[DEMO] '}Classic ${label} (cmd=${commandId}, val=${value})`, frame);
  }

  disconnect() {
    if (this.device?.gatt?.connected) {
      this.device.gatt.disconnect();
    }
    this.mode = 'demo';
    this.server = null;
    this.mpidSession = null;
    this.rxBuffer = new Uint8Array(0);
    this.dispatchEvent(new CustomEvent('status', { detail: { connected: false, mode: 'demo' } }));
  }

  selectDemoDevice(code) {
    const found = DEVICE_CATALOG.find((d) => d.code === code);
    if (found) {
      this.activeCatalogDevice = found;
      this.log('info', `Apparaat geselecteerd: ${found.name.nl} (${found.code.toUpperCase()})`);
      this.dispatchEvent(new CustomEvent('device-changed', { detail: found }));
    }
  }
}
