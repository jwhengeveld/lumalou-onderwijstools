/**
 * LumaLink Dual-Transport Bluetooth LE Engine
 * Automatically selects:
 * 1. Native Capacitor Bluetooth LE (@capacitor-community/bluetooth-le) on Android APK & iOS CoreBluetooth
 * 2. Web Bluetooth API (navigator.bluetooth) on Chrome / Edge / Bluefy browsers
 *
 * Protocols:
 * - MagicBullet (Lumalou GLD09, Sleepytime Bunny GMN58) — MPID P-256 ECDH + AES-128-CTR
 * - MagicWand (Deluxe Soother / Whisper GHP38) — MPID handshake
 * - Classic Smart Connect (E2BCFFF0-...) — GATT attributes
 * - Virtual / Demo mode for all 16 compatible devices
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

const MATTEL_COMPANY_ID = 0x03b6;
const LAST_BLE_STORAGE_KEY = 'lumalink_last_ble_v1';

function bytesToCompactHex(bytes) {
  return Array.from(bytes, (b) => (b & 0xff).toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  if (!hex) return new Uint8Array(0);
  if (hex instanceof Uint8Array) return hex;
  if (hex instanceof DataView) return new Uint8Array(hex.buffer, hex.byteOffset, hex.byteLength);
  const clean = String(hex).replace(/[^0-9a-fA-F]/g, '');
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export class SmartConnectBLE extends EventTarget {
  constructor() {
    super();
    this.device = null;
    this.nativeDeviceId = null;
    this.nativeServiceUuid = null;
    this.nativeListeners = [];
    this.nativeInitialized = false;
    this.server = null;
    this.mode = 'demo'; // 'ble' | 'demo'
    this.activeCatalogDevice = DEVICE_CATALOG[0];
    this.mpidSession = null;
    this.chars = {};
    this.logs = [];
    this.rxBuffer = new Uint8Array(0);
    this._writeChain = Promise.resolve();
  }

  static isNativeCapacitor() {
    return Boolean(
      typeof window !== 'undefined' &&
      window.Capacitor?.isNativePlatform?.() &&
      window.Capacitor?.Plugins?.BluetoothLe
    );
  }

  static isWebBluetoothSupported() {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  static isSupported() {
    return SmartConnectBLE.isNativeCapacitor() || SmartConnectBLE.isWebBluetoothSupported();
  }

  _getNativePlugin() {
    return window.Capacitor?.Plugins?.BluetoothLe || null;
  }

  log(direction, label, bytes = null) {
    const entry = {
      ts: new Date().toLocaleTimeString([], { hour12: false }),
      direction,
      label,
      hex: bytes ? toHex(bytes) : '',
    };
    this.logs.unshift(entry);
    if (this.logs.length > 120) this.logs.pop();
    this.dispatchEvent(new CustomEvent('log', { detail: entry }));
  }

  _enqueueWrite(fn) {
    this._writeChain = this._writeChain.then(fn, fn);
    return this._writeChain;
  }

  async _writeWebChar(char, data, preferWithoutResponse = false) {
    if (preferWithoutResponse && char.properties?.writeWithoutResponse && typeof char.writeValueWithoutResponse === 'function') {
      await char.writeValueWithoutResponse(data);
    } else if (char.properties?.write && typeof char.writeValueWithResponse === 'function') {
      await char.writeValueWithResponse(data);
    } else {
      await char.writeValue(data);
    }
  }

  // ==================== NATIVE CAPACITOR BLE SCAN & CONNECT ====================

  async _ensureNativeInit() {
    const BLE = this._getNativePlugin();
    if (!BLE) throw new Error('Native Bluetooth plugin not available');
    if (!this.nativeInitialized) {
      await BLE.initialize({ androidNeverForLocation: true });
      this.nativeInitialized = true;
    }
    return BLE;
  }

  async startNativeScan(onFound, acceptAll = false) {
    const BLE = await this._ensureNativeInit();
    await this.stopNativeScan();

    const uniqueServices = [...new Set(DEVICE_CATALOG.map((d) => d.serviceUuid.toLowerCase()))];
    this.log('info', acceptAll
      ? 'Native BLE scan (all devices)...'
      : `Native BLE scan (${uniqueServices.length} services)...`);

    const scanListener = await BLE.addListener('onScanResult', (res) => {
      if (!res?.device?.deviceId) return;
      onFound({
        deviceId: res.device.deviceId,
        name: res.device.name || res.localName || '',
        rssi: typeof res.rssi === 'number' ? res.rssi : null,
        uuids: (res.uuids || []).map((u) => String(u).toLowerCase()),
      });
    });
    this._scanListener = scanListener;

    const options = acceptAll
      ? { allowDuplicates: false }
      : { services: uniqueServices, allowDuplicates: false };
    await BLE.requestLEScan(options);
  }

  async stopNativeScan() {
    const BLE = this._getNativePlugin();
    if (!BLE) return;
    if (this._scanListener) {
      try { await this._scanListener.remove(); } catch { /* ignore */ }
      this._scanListener = null;
    }
    try { await BLE.stopLEScan(); } catch { /* ignore */ }
  }

  async connectNativeDevice(deviceId, bleName = '') {
    const BLE = await this._ensureNativeInit();
    await this.stopNativeScan();
    await this._cleanupNativeListeners();

    this.log('info', `Native BLE connecting to ${bleName || deviceId}...`);
    const discKey = `disconnected|${deviceId}`;
    const discListener = await BLE.addListener(discKey, () => {
      this.log('warn', `Disconnected from ${bleName || deviceId}`);
      this._resetConnectionState();
    });
    this.nativeListeners.push(discListener);

    await BLE.connect({ deviceId });
    this.nativeDeviceId = deviceId;

    const { services } = await BLE.getServices({ deviceId });
    const discoveredUuids = (services || []).map((s) => String(s.uuid).toLowerCase());
    this.log('info', `Services: ${discoveredUuids.join(', ')}`);

    let matched = DEVICE_CATALOG.find((d) => discoveredUuids.includes(d.serviceUuid.toLowerCase()));
    if (!matched) {
      await BLE.disconnect({ deviceId }).catch(() => {});
      throw new Error('No compatible Smart Connect BLE service found on this device.');
    }

    if (matched.protocol === 'magic-bullet' || matched.protocol === 'magic-wand') {
      matched = await this._initNativeMagicConnection(BLE, deviceId, matched);
    } else {
      await this._initNativeClassicConnection(BLE, deviceId, matched, services);
    }

    this.activeCatalogDevice = matched;
    this.mode = 'ble';
    this._saveLastNativeDevice({
      deviceId,
      bleName: bleName || matched.name.en,
      deviceCode: matched.code,
    });
    this.dispatchEvent(new CustomEvent('status', {
      detail: { connected: true, mode: 'ble', native: true, device: matched, bleName: bleName || matched.name.en },
    }));

    if (matched.protocol === 'magic-bullet') {
      await this.sendMagicBulletCommand(52, [], 'SEND_PAIRING_COMPLETE');
      await this.sendMagicBulletCommand(83, [], 'REQUEST_GLOBAL_STATE');
      await this.sendMagicBulletCommand(122, [], 'REQUEST_CLOCK_SETTINGS');
      await this.sendMagicBulletCommand(49, [], 'REQUEST_CURRENT_DATE');
    }

    return matched;
  }

  getLastNativeDevice() {
    try {
      const raw = localStorage.getItem(LAST_BLE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.deviceId ? parsed : null;
    } catch {
      return null;
    }
  }

  _saveLastNativeDevice(info) {
    try {
      localStorage.setItem(LAST_BLE_STORAGE_KEY, JSON.stringify({ ...info, savedAt: Date.now() }));
    } catch { /* ignore */ }
  }

  clearLastNativeDevice() {
    try {
      localStorage.removeItem(LAST_BLE_STORAGE_KEY);
    } catch { /* ignore */ }
  }

  async _initNativeMagicConnection(BLE, deviceId, catalogDevice) {
    const uuids = catalogDevice.protocol === 'magic-wand' ? MAGIC_WAND_UUIDS : MAGIC_BULLET_UUIDS;
    this.nativeServiceUuid = uuids.service;
    this.chars = {
      tx: uuids.tx,
      rx: uuids.rx,
      factory: uuids.factory,
      session: uuids.session,
    };

    const notifKey = `notification|${deviceId}|${uuids.service}|${uuids.rx}`;
    const rxListener = await BLE.addListener(notifKey, async (ev) => {
      const chunk = hexToBytes(ev?.value);
      if (chunk.length) await this._handleMagicRx(chunk);
    });
    this.nativeListeners.push(rxListener);

    await BLE.startNotifications({
      deviceId,
      service: uuids.service,
      characteristic: uuids.rx,
    });

    const factoryRes = await BLE.read({
      deviceId,
      service: uuids.service,
      characteristic: uuids.factory,
    });
    const factoryBytes = hexToBytes(factoryRes?.value);
    this.log('rx', `FACTORY token (${factoryBytes.length}B)`, factoryBytes.slice(0, 24));

    this.mpidSession = new MpidSession();
    const handshake = await this.mpidSession.startSession(factoryBytes);

    if (this.mpidSession.token?.apNumber) {
      const byApn = DEVICE_CATALOG.find((d) => d.apn === this.mpidSession.token.apNumber);
      if (byApn) catalogDevice = byApn;
      this.log('info', `MPID OK — APN: ${this.mpidSession.token.apNumber}, Serial: ${this.mpidSession.token.serial}`);
    }

    await this._enqueueWrite(async () => {
      await BLE.write({
        deviceId,
        service: uuids.service,
        characteristic: uuids.session,
        value: bytesToCompactHex(handshake),
      });
    });
    this.log('tx', 'MPID ECDH PubKey + Salt → SESSION (37B)', handshake);

    if (catalogDevice.protocol === 'magic-bullet') {
      await this._sendMagicEncrypted(MagicBullet.requestVersion(), 'REQUEST_VERSION', true);
      await this._sendMagicEncrypted(MagicBullet.readBatteryVoltage(), 'READ_BATTERY_VOLTAGE', true);
      await this._sendMagicEncrypted(MagicBullet.enableRx(), 'ENABLE_SPI_RX', true);
    }

    return catalogDevice;
  }

  async _initNativeClassicConnection(BLE, deviceId, catalogDevice, services) {
    this.nativeServiceUuid = catalogDevice.serviceUuid.toLowerCase();
    const svc = (services || []).find((s) => String(s.uuid).toLowerCase() === this.nativeServiceUuid);
    this.chars = {};
    for (const c of svc?.characteristics || []) {
      const u = String(c.uuid).toLowerCase();
      const short = u.slice(4, 8);
      if (short === 'fff1') this.chars.state = u;
      if (short === 'fff2') this.chars.stateUpdate = u;
      if (short === 'fff4') this.chars.infraUpdate = u;
      if (short === 'fff5') this.chars.infraState = u;
    }
    this.log('info', `Classic Native GATT connected (${Object.keys(this.chars).join(', ')})`);
    if (this.chars.infraState) {
      const res = await BLE.read({ deviceId, service: this.nativeServiceUuid, characteristic: this.chars.infraState });
      this.log('rx', 'Infrastructure state', hexToBytes(res?.value));
    }
  }

  async _cleanupNativeListeners() {
    for (const l of this.nativeListeners) {
      try { await l.remove(); } catch { /* ignore */ }
    }
    this.nativeListeners = [];
  }

  // ==================== WEB BLUETOOTH CONNECT ====================

  async connectHardware(acceptAll = false) {
    if (!SmartConnectBLE.isWebBluetoothSupported()) {
      throw new Error('Web Bluetooth is not supported in this browser.');
    }

    const uniqueServices = [...new Set(DEVICE_CATALOG.map((d) => d.serviceUuid))];
    this.log('info', acceptAll
      ? 'Web BLE scan (all devices)...'
      : `Web BLE scan for Mattel (0x03B6) & ${uniqueServices.length} services...`);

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
      this.log('warn', `Disconnected from ${device.name || 'device'}`);
      this._resetConnectionState();
    });

    this.log('info', `Connecting to ${device.name || device.id}...`);
    this.server = await device.gatt.connect();
    const services = await this.server.getPrimaryServices();
    const discoveredUuids = services.map((s) => s.uuid.toLowerCase());
    this.log('info', `Found services: ${discoveredUuids.join(', ')}`);

    let matched = DEVICE_CATALOG.find((d) => discoveredUuids.includes(d.serviceUuid.toLowerCase()));
    if (!matched) {
      throw new Error('No compatible Smart Connect BLE service found on this device.');
    }

    if (matched.protocol === 'magic-bullet' || matched.protocol === 'magic-wand') {
      matched = await this._initWebMagicConnection(matched);
    } else {
      await this._initWebClassicConnection(matched);
    }

    this.activeCatalogDevice = matched;
    this.mode = 'ble';
    this.dispatchEvent(new CustomEvent('status', {
      detail: { connected: true, mode: 'ble', native: false, device: matched, bleName: device.name || matched.name.en },
    }));

    if (matched.protocol === 'magic-bullet') {
      await this.sendMagicBulletCommand(52, [], 'SEND_PAIRING_COMPLETE');
      await this.sendMagicBulletCommand(83, [], 'REQUEST_GLOBAL_STATE');
      await this.sendMagicBulletCommand(49, [], 'REQUEST_CURRENT_DATE');
    }

    return matched;
  }

  async _initWebMagicConnection(catalogDevice) {
    const uuids = catalogDevice.protocol === 'magic-wand' ? MAGIC_WAND_UUIDS : MAGIC_BULLET_UUIDS;
    const service = await this.server.getPrimaryService(uuids.service);
    this.chars = {
      tx: await service.getCharacteristic(uuids.tx),
      rx: await service.getCharacteristic(uuids.rx),
      factory: await service.getCharacteristic(uuids.factory),
      session: await service.getCharacteristic(uuids.session),
    };

    await this.chars.rx.startNotifications();
    this.chars.rx.addEventListener('characteristicvaluechanged', async (ev) => {
      const chunk = new Uint8Array(ev.target.value.buffer);
      await this._handleMagicRx(chunk);
    });

    const factoryView = await this.chars.factory.readValue();
    const factoryBytes = new Uint8Array(factoryView.buffer);
    this.log('rx', `FACTORY token (${factoryBytes.length}B)`, factoryBytes.slice(0, 24));

    this.mpidSession = new MpidSession();
    const handshake = await this.mpidSession.startSession(factoryBytes);

    if (this.mpidSession.token?.apNumber) {
      const byApn = DEVICE_CATALOG.find((d) => d.apn === this.mpidSession.token.apNumber);
      if (byApn) catalogDevice = byApn;
      this.log('info', `MPID OK — APN: ${this.mpidSession.token.apNumber}, Serial: ${this.mpidSession.token.serial}`);
    }

    await this._enqueueWrite(async () => {
      await this._writeWebChar(this.chars.session, handshake, false);
    });
    this.log('tx', 'MPID ECDH PubKey + Salt → SESSION (37B)', handshake);

    if (catalogDevice.protocol === 'magic-bullet') {
      await this._sendMagicEncrypted(MagicBullet.requestVersion(), 'REQUEST_VERSION', true);
      await this._sendMagicEncrypted(MagicBullet.readBatteryVoltage(), 'READ_BATTERY_VOLTAGE', true);
      await this._sendMagicEncrypted(MagicBullet.enableRx(), 'ENABLE_SPI_RX', true);
    }

    return catalogDevice;
  }

  async _initWebClassicConnection(catalogDevice) {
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
    this.log('info', `Classic GATT connected (${Object.keys(this.chars).join(', ')})`);
    if (this.chars.infraState) {
      const val = await this.chars.infraState.readValue();
      this.log('rx', 'Infrastructure state', new Uint8Array(val.buffer));
    }
  }

  // ==================== SHARED RX & TX ====================

  async _handleMagicRx(chunk) {
    const combined = new Uint8Array(this.rxBuffer.length + chunk.length);
    combined.set(this.rxBuffer, 0);
    combined.set(chunk, this.rxBuffer.length);
    this.rxBuffer = combined;

    while (this.rxBuffer.length >= 8) {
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
          this.log('rx', `MPID RX (${decrypted.length}B)`, decrypted);
          if (decrypted[0] === 0x00 && decrypted.length >= 2) {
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
        this.log('warn', `Decrypt error: ${err.message}`);
      }
    }
  }

  async _sendMagicEncrypted(rawBody, label, forceBle = false) {
    const isNative = Boolean(this.nativeDeviceId && this._getNativePlugin());
    const canSend = (forceBle || this.mode === 'ble') && this.mpidSession?.ready && this.chars.tx;
    if (!canSend) {
      this.log('tx', `[DEMO] ${label}`, rawBody);
      return;
    }

    const packet = await this.mpidSession.encryptPacket(rawBody);
    try {
      await this._enqueueWrite(async () => {
        if (isNative) {
          const BLE = this._getNativePlugin();
          for (let offset = 0; offset < packet.length; offset += 20) {
            const slice = packet.slice(offset, offset + 20);
            try {
              await BLE.writeWithoutResponse({
                deviceId: this.nativeDeviceId,
                service: this.nativeServiceUuid,
                characteristic: this.chars.tx,
                value: bytesToCompactHex(slice),
              });
            } catch {
              await BLE.write({
                deviceId: this.nativeDeviceId,
                service: this.nativeServiceUuid,
                characteristic: this.chars.tx,
                value: bytesToCompactHex(slice),
              });
            }
          }
        } else {
          for (let offset = 0; offset < packet.length; offset += 20) {
            const slice = packet.slice(offset, offset + 20);
            await this._writeWebChar(this.chars.tx, slice, true);
          }
        }
      });
      this.log('tx', `${label} (${packet.length}B)`, rawBody);
    } catch (err) {
      this.log('warn', `BLE write failed (${label}): ${err?.message || err}`);
      if (!isNative && !this.device?.gatt?.connected) {
        this._resetConnectionState();
      }
    }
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

  _resetConnectionState() {
    this.mode = 'demo';
    this.server = null;
    this.nativeDeviceId = null;
    this.nativeServiceUuid = null;
    this.mpidSession = null;
    this.rxBuffer = new Uint8Array(0);
    this.dispatchEvent(new CustomEvent('status', { detail: { connected: false, mode: 'demo' } }));
  }

  async disconnect() {
    if (this.nativeDeviceId && this._getNativePlugin()) {
      const id = this.nativeDeviceId;
      await this._cleanupNativeListeners();
      try { await this._getNativePlugin().disconnect({ deviceId: id }); } catch { /* ignore */ }
    }
    if (this.device?.gatt?.connected) {
      this.device.gatt.disconnect();
    }
    this._resetConnectionState();
  }

  selectDemoDevice(code) {
    const found = DEVICE_CATALOG.find((d) => d.code === code);
    if (found) {
      this.activeCatalogDevice = found;
      this.log('info', `Selected device: ${found.name.en} (${found.code.toUpperCase()})`);
      this.dispatchEvent(new CustomEvent('device-changed', { detail: found }));
    }
  }
}
