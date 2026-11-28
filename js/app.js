import {
  DEVICE_CATALOG,
  LUMA_LIGHT_COLORS,
  LUMA_AUDIO_MODES,
  LUMA_TASKS,
  DURATION_OPTIONS,
  OFFICIAL_AUDIO_TRACKS,
} from './devices-catalog.js';
import { SmartConnectBLE } from './ble-engine.js';
import { toBcd, parseLumaGlobalState } from './mpid-crypto.js';

const I18N = {
  nl: {
    tabDevice: 'Bediening',
    tabMusic: 'Slaapliedjes (29)',
    connectBle: 'Verbind Bluetooth',
    disconnectBle: 'Verbonden · Verbreek',
    connection: 'Verbinding',
    protocol: 'Protocol',
    productCode: 'Modelcode',
    masterPower: 'Apparaat actief',
    demoStatus: 'Demo-modus (lokaal)',
    bleStatus: 'Bluetooth GATT actief',
    musicTitle: 'Officiële slaapliedjes & muziek',
    musicSubtitle: 'Alle 29 originele nummers uit de Fisher-Price Smart Connect app, direct afspeelbaar in je browser.',
    catAll: 'Alles (29)',
    catClassical: 'Klassiek (6)',
    catLullaby: 'Slaapliedjes (11)',
    catOriginals: 'Originals (12)',
    sleepTimer: 'Slaaptimer',
    timerOff: 'Uit',
    chooseDevice: 'Kies een Fisher-Price apparaat',
    chooseDeviceDesc: 'Kies een van de 16 ondersteunde Smart Connect-apparaten om direct te bedienen of in demo-modus te testen.',
    bleLogTitle: 'Bluetooth protocollog',
    bleLogDesc: 'Live overzicht van verzonden en ontvangen BLE GATT-commando’s en MPID-pakketten.',
    bleScanAll: 'Apparaat niet zichtbaar? Scan alle BLE-apparaten',
    lightSection: 'Nachtlamp & lichtkleur',
    brightness: 'Helderheid',
    lightOn: 'Nachtlamp ingeschakeld',
    audioSection: 'Geluid & muziek',
    audioOn: 'Geluid afspelen',
    audioMode: 'Geluidsmodus',
    volume: 'Volume',
    duration: 'Speelduur',
    routineSection: 'Bedtijdroutine & sterrenbeloning',
    startRoutine: 'Start bedtijdroutine',
    resetRoutine: 'Reset sterren',
    scheduleSection: 'Slaaptrainer & dutjes',
    sleepyTime: 'Bedtijd (Sleepytime)',
    wakeTime: 'Opstaan (Ready to Rise)',
    napDuration: 'Dutjestimer',
    startNap: 'Start dutje',
    syncClock: 'Synchroniseer klok',
    motionSection: 'Beweging & vibratie',
    swingSpeed: 'Snelheid',
    off: 'Uit',
    mobileAccessory: 'Mobiel / projector',
    vibration: 'Vibratie',
    projector: 'Projector',
    microphone: 'Geluidssensor (microfoon)',
    soothingResponse: 'Kalmeringsrespons (huil- & bewegingsdetectie)',
    crySensor: 'Huil- en bewegingsdetectie',
    checkLight: 'Controlelampje (Check Light)',
    floorLight: 'Vloerlampje (Floor Light)',
    panelLight: 'Bedieningspaneel-verlichting',
    simCry: 'Test huilrespons',
    simMotion: 'Test bewegingsrespons',
    presetsSection: 'Opgeslagen voorkeuren',
    savePreset: 'Huidige stand opslaan',
  },
  en: {
    tabDevice: 'Controls',
    tabMusic: 'Lullabies (29)',
    connectBle: 'Connect Bluetooth',
    disconnectBle: 'Connected · Disconnect',
    connection: 'Connection',
    protocol: 'Protocol',
    productCode: 'Model code',
    masterPower: 'Device power',
    demoStatus: 'Demo mode (local)',
    bleStatus: 'Bluetooth GATT active',
    musicTitle: 'Official lullabies & music',
    musicSubtitle: 'All 29 original tracks from the Fisher-Price Smart Connect app, playable right in your browser.',
    catAll: 'All (29)',
    catClassical: 'Classical (6)',
    catLullaby: 'Lullabies (11)',
    catOriginals: 'Originals (12)',
    sleepTimer: 'Sleep timer',
    timerOff: 'Off',
    chooseDevice: 'Choose a Fisher-Price device',
    chooseDeviceDesc: 'Pick any of the 16 supported Smart Connect devices to control or explore in demo mode.',
    bleLogTitle: 'Bluetooth protocol log',
    bleLogDesc: 'Live trace of outgoing and incoming BLE GATT commands and MPID frames.',
    bleScanAll: 'Device not listed? Scan all BLE devices',
    lightSection: 'Nightlight & color',
    brightness: 'Brightness',
    lightOn: 'Nightlight enabled',
    audioSection: 'Sound & music',
    audioOn: 'Play audio',
    audioMode: 'Audio mode',
    volume: 'Volume',
    duration: 'Duration',
    routineSection: 'Bedtime routine & star rewards',
    startRoutine: 'Start bedtime routine',
    resetRoutine: 'Reset stars',
    scheduleSection: 'Sleep trainer & naps',
    sleepyTime: 'Bedtime (Sleepytime)',
    wakeTime: 'Wake time (Ready to Rise)',
    napDuration: 'Nap timer',
    startNap: 'Start nap',
    syncClock: 'Sync clock',
    motionSection: 'Motion & vibration',
    swingSpeed: 'Speed',
    off: 'Off',
    mobileAccessory: 'Mobile / projector',
    vibration: 'Vibration',
    projector: 'Projector',
    microphone: 'Sound sensor (microphone)',
    soothingResponse: 'Soothing response (cry & motion detection)',
    crySensor: 'Cry & motion detection',
    checkLight: 'Check light',
    floorLight: 'Floor light',
    panelLight: 'Control panel light',
    simCry: 'Simulate cry response',
    simMotion: 'Simulate motion response',
    presetsSection: 'Saved presets',
    savePreset: 'Save current preset',
  },
};

const ble = new SmartConnectBLE();

const state = {
  lang: 'nl',
  view: 'device',
  device: DEVICE_CATALOG[0],
  descriptor: null,
  masterPower: true,
  // Lumalou & Bunny state
  lightOn: true,
  lightColorId: 0,
  brightness: 6,
  audioOn: false,
  audioMode: 0,
  volume: 5,
  durationId: 1,
  routineDone: new Set([1, 2]),
  sleepyTime: '19:30',
  wakeTime: '07:00',
  napMins: 45,
  // Whisper state
  crySensorOn: true,
  checkLightOn: true,
  floorLightOn: false,
  panelLightOn: true,
  vibeLevel: 1,
  // Classic device state
  classic: {
    swingSpeed: 2,
    motion: 1,
    soundMode: 1,
    volumeLevel: 4,
    accessoryState: 1,
    nightLightState: 1,
    projectorStatus: 1,
    vibrationMode: 1,
    microphoneState: 0,
    starColor: 0,
    soundTimer: 1,
    motionTimer: 1,
  },
  // Music player state
  musicCategory: 'all',
  currentTrackIndex: 0,
  isPlaying: false,
  sleepTimerEnd: null,
  sleepTimerInterval: null,
};

const t = (key) => I18N[state.lang][key] || key;

const $ = (id) => document.getElementById(id);

// Fallback for light-dismiss on <dialog closedby="any"> when browser lacks closedBy (per modern-web-guidance `dialog`)
function initDialogLightDismissFallback() {
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    }
  }
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });
  }
}

async function loadDescriptor(code) {
  try {
    const res = await fetch(`data/devices/${code}.json`);
    if (res.ok) {
      state.descriptor = await res.json();
      return;
    }
  } catch {
    // Ignore fetch error in offline fallback
  }
  state.descriptor = null;
}

function getActiveColorObj() {
  return LUMA_LIGHT_COLORS.find((c) => c.id === state.lightColorId) || LUMA_LIGHT_COLORS[0];
}

function renderStageVisual() {
  const host = $('stage-visual');
  const dev = state.device;
  const color = getActiveColorObj();
  const glowOpacity = state.masterPower && state.lightOn ? 0.15 + (state.brightness / 9) * 0.55 : 0.05;

  let svgMarkup = '';
  let statusText = '';

  if (dev.panelType === 'lumalou') {
    const starsEarned = state.routineDone.size;
    statusText = state.masterPower
      ? `${color[state.lang]} · ${Math.round((state.brightness / 9) * 100)}% · ★ ${starsEarned}/${LUMA_TASKS.length}`
      : t('off');
    svgMarkup = `
      <svg class="stage-svg" viewBox="0 0 160 130" aria-hidden="true">
        <path d="M44 96h74c15 0 27-11.5 27-26 0-13.2-9.8-24.2-22.8-25.8C118.8 25.5 102.5 12 83 12c-20.5 0-37.3 14.9-40.3 34.5C27.2 48.5 15 61.4 15 77c0 10.5 8.5 19 19 19h10z"
          fill="${state.masterPower && state.lightOn ? color.hex : '#2a3756'}" fill-opacity="${state.masterPower && state.lightOn ? 0.28 : 0.45}"
          stroke="${state.masterPower && state.lightOn ? color.hex : '#6f82a8'}" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="66" cy="62" r="4" fill="#f3efe6"/>
        <circle cx="98" cy="62" r="4" fill="#f3efe6"/>
        <path d="M72 74c3.5 4.2 12.5 4.2 16 0" fill="none" stroke="#f3efe6" stroke-width="3" stroke-linecap="round"/>
        <text x="80" y="118" text-anchor="middle" fill="#f4b956" font-size="14" font-weight="700">${'★'.repeat(Math.min(starsEarned, 5))}</text>
      </svg>`;
  } else if (dev.panelType === 'bunny') {
    statusText = state.masterPower ? `${color[state.lang]} · ${Math.round((state.brightness / 9) * 100)}%` : t('off');
    svgMarkup = `
      <svg class="stage-svg" viewBox="0 0 140 150" aria-hidden="true">
        <ellipse cx="52" cy="36" rx="11" ry="30" fill="${color.hex}" fill-opacity="0.22" stroke="${color.hex}" stroke-width="2.5"/>
        <ellipse cx="88" cy="36" rx="11" ry="30" fill="${color.hex}" fill-opacity="0.22" stroke="${color.hex}" stroke-width="2.5"/>
        <circle cx="70" cy="92" r="38" fill="${state.lightOn ? color.hex : '#2a3756'}" fill-opacity="0.28" stroke="${state.lightOn ? color.hex : '#6f82a8'}" stroke-width="3"/>
        <circle cx="57" cy="86" r="3.5" fill="#f3efe6"/>
        <circle cx="83" cy="86" r="3.5" fill="#f3efe6"/>
        <path d="M64 98c2.5 3 9.5 3 12 0" fill="none" stroke="#f3efe6" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`;
  } else if (dev.panelType === 'whisper') {
    statusText = state.masterPower
      ? `${state.crySensorOn ? (state.lang === 'nl' ? 'Huilsensor actief' : 'Cry sensor on') : (state.lang === 'nl' ? 'Handmatig' : 'Manual')} · Vol ${state.volume}/9`
      : t('off');
    svgMarkup = `
      <svg class="stage-svg" viewBox="0 0 140 140" aria-hidden="true">
        <rect x="26" y="24" width="88" height="92" rx="26" fill="${state.checkLightOn ? '#f4b956' : '#2a3756'}" fill-opacity="0.2" stroke="${state.checkLightOn ? '#f4b956' : '#6f82a8'}" stroke-width="3"/>
        <circle cx="70" cy="64" r="20" fill="none" stroke="#f4b956" stroke-width="2.5" stroke-dasharray="5 5"/>
        <circle cx="70" cy="64" r="7" fill="#f4b956"/>
        <path d="M48 98h44" stroke="#a3b3cf" stroke-width="3" stroke-linecap="round"/>
      </svg>`;
  } else {
    const speed = state.classic.swingSpeed;
    statusText = state.masterPower
      ? `${t('swingSpeed')}: ${speed === 0 ? t('off') : speed} · ${t('volume')}: ${state.classic.volumeLevel}/7`
      : t('off');
    svgMarkup = `
      <svg class="stage-svg" viewBox="0 0 140 140" aria-hidden="true">
        <circle cx="70" cy="70" r="46" fill="#42a5f5" fill-opacity="0.14" stroke="#7bb2ff" stroke-width="2.5"/>
        <path d="M70 30v40l26 16" fill="none" stroke="#f4b956" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="70" cy="70" r="6" fill="#f4b956"/>
      </svg>`;
  }

  host.innerHTML = `
    <div class="stage-glow" style="background:${color.hex}; opacity:${glowOpacity};"></div>
    ${svgMarkup}
    <div class="stage-status-line">${statusText}</div>
  `;
}

function renderLumalouOrBunnyControls() {
  const isLuma = state.device.panelType === 'lumalou';
  const colors = isLuma ? LUMA_LIGHT_COLORS : LUMA_LIGHT_COLORS.slice(0, 4);
  const audioModes = isLuma ? LUMA_AUDIO_MODES : LUMA_AUDIO_MODES.slice(0, 5);

  const root = $('controls-root');
  root.innerHTML = `
    <section class="control-section">
      <div class="section-head">
        <h2>${t('lightSection')}</h2>
        <span class="section-value">${Math.round((state.brightness / 9) * 100)}%</span>
      </div>
      <div class="field" style="margin-bottom:1rem;">
        <label class="switch-row">
          <span>${t('lightOn')}</span>
          <input type="checkbox" switch id="ctl-light-on" ${state.lightOn ? 'checked' : ''}>
        </label>
      </div>
      <div class="color-swatches" id="ctl-color-swatches">
        ${colors.map((c) => `
          <button type="button" class="swatch-btn" data-color-id="${c.id}" aria-pressed="${state.lightColorId === c.id}">
            <span class="swatch-dot" style="background:${c.gradient || c.hex};"></span>
            <span>${c[state.lang]}</span>
          </button>
        `).join('')}
      </div>
      <div class="field" style="margin-top:1rem;">
        <div class="field-label">
          <span>${t('brightness')}</span>
          <strong id="val-brightness">${state.brightness} / 9</strong>
        </div>
        <input type="range" id="ctl-brightness" class="range-input" min="0" max="9" value="${state.brightness}">
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <h2>${t('audioSection')}</h2>
        <span class="section-value">${state.audioOn ? (state.lang === 'nl' ? 'Speelt af' : 'Playing') : t('off')}</span>
      </div>
      <div class="control-grid">
        <div class="field">
          <label class="switch-row">
            <span>${t('audioOn')}</span>
            <input type="checkbox" switch id="ctl-audio-on" ${state.audioOn ? 'checked' : ''}>
          </label>
        </div>
        <div class="field">
          <label class="field-label" for="ctl-audio-mode"><span>${t('audioMode')}</span></label>
          <select id="ctl-audio-mode" class="select-input">
            ${audioModes.map((m) => `<option value="${m.id}" ${state.audioMode === m.id ? 'selected' : ''}>${m[state.lang]}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <div class="field-label">
            <span>${t('volume')}</span>
            <strong id="val-volume">${state.volume} / 9</strong>
          </div>
          <input type="range" id="ctl-volume" class="range-input" min="0" max="9" value="${state.volume}">
        </div>
        <div class="field">
          <label class="field-label" for="ctl-duration"><span>${t('duration')}</span></label>
          <select id="ctl-duration" class="select-input">
            ${DURATION_OPTIONS.map((d) => `<option value="${d.id}" ${state.durationId === d.id ? 'selected' : ''}>${d[state.lang]}</option>`).join('')}
          </select>
        </div>
      </div>
    </section>

    ${isLuma ? `
    <section class="control-section">
      <div class="section-head">
        <h2>${t('routineSection')}</h2>
        <span class="section-value">★ ${state.routineDone.size} / ${LUMA_TASKS.length}</span>
      </div>
      <div class="routine-list">
        ${LUMA_TASKS.map((task) => {
          const done = state.routineDone.has(task.id);
          return `
            <button type="button" class="routine-item ${done ? 'done' : ''}" data-task-id="${task.id}">
              <span>${task.icon} ${task[state.lang]}</span>
              <span class="routine-star" aria-hidden="true">${done ? '★' : '☆'}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="routine-actions">
        <button type="button" class="btn-primary" id="btn-start-routine">${t('startRoutine')}</button>
        <button type="button" class="btn-ghost" id="btn-reset-routine">${t('resetRoutine')}</button>
      </div>
    </section>
    ` : ''}

    <section class="control-section">
      <div class="section-head">
        <h2>${t('scheduleSection')}</h2>
        <button type="button" class="btn-ghost" id="btn-sync-clock">${t('syncClock')}</button>
      </div>
      <div class="control-grid">
        <div class="field">
          <label class="field-label" for="ctl-sleepy-time"><span>${t('sleepyTime')}</span></label>
          <input type="time" id="ctl-sleepy-time" class="time-input" value="${state.sleepyTime}">
        </div>
        <div class="field">
          <label class="field-label" for="ctl-wake-time"><span>${t('wakeTime')}</span></label>
          <input type="time" id="ctl-wake-time" class="time-input" value="${state.wakeTime}">
        </div>
        <div class="field">
          <label class="field-label" for="ctl-nap-mins"><span>${t('napDuration')}</span></label>
          <select id="ctl-nap-mins" class="select-input">
            ${[15, 30, 45, 60, 90, 120].map((m) => `<option value="${m}" ${state.napMins === m ? 'selected' : ''}>${m} min</option>`).join('')}
          </select>
        </div>
        <div class="field" style="justify-content:flex-end;">
          <button type="button" class="btn-primary" id="btn-start-nap">${t('startNap')}</button>
        </div>
      </div>
    </section>
  `;

  // Bind events with real MagicBullet command bytes (from FPLumaModel.java / FPBunnyModel.java)
  $('ctl-light-on').addEventListener('change', (e) => {
    state.lightOn = e.target.checked;
    if (state.lightOn) {
      ble.sendMagicBulletCommand(60, [state.lightColorId], `SET_LIGHT_COLOR (${state.lightColorId})`);
    } else {
      ble.sendMagicBulletCommand(62, [], 'TURN_OFF_CLOUD_BACKLIGHT');
    }
    renderStageVisual();
  });

  root.querySelectorAll('.swatch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lightColorId = Number(btn.dataset.colorId);
      state.lightOn = true;
      ble.sendMagicBulletCommand(60, [state.lightColorId], `SET_LIGHT_COLOR (${state.lightColorId})`);
      renderControls();
      renderStageVisual();
    });
  });

  $('ctl-brightness').addEventListener('input', (e) => {
    state.brightness = Number(e.target.value);
    $('val-brightness').textContent = `${state.brightness} / 9`;
    renderStageVisual();
  });
  $('ctl-brightness').addEventListener('change', () => {
    ble.sendMagicBulletCommand(58, [state.brightness], `SET_LED_BRIGHTNESS (${state.brightness})`);
  });

  $('ctl-audio-on').addEventListener('change', (e) => {
    state.audioOn = e.target.checked;
    if (state.audioOn) {
      ble.sendMagicBulletCommand(63, [state.audioMode], `PLAY_AUDIO (${state.audioMode})`);
    } else {
      ble.sendMagicBulletCommand(56, [], 'TURN_OFF_AUDIO');
    }
    renderControls();
  });

  $('ctl-audio-mode').addEventListener('change', (e) => {
    state.audioMode = Number(e.target.value);
    state.audioOn = true;
    ble.sendMagicBulletCommand(63, [state.audioMode], `PLAY_AUDIO (${state.audioMode})`);
    renderControls();
  });

  $('ctl-volume').addEventListener('input', (e) => {
    state.volume = Number(e.target.value);
    $('val-volume').textContent = `${state.volume} / 9`;
  });
  $('ctl-volume').addEventListener('change', () => {
    ble.sendMagicBulletCommand(55, [state.volume], `SET_VOLUME (${state.volume})`);
  });

  $('ctl-duration').addEventListener('change', (e) => {
    state.durationId = Number(e.target.value);
    ble.sendMagicBulletCommand(66, [state.durationId], `SET_PLAYLIST_DURATION (${state.durationId})`);
  });

  if (isLuma) {
    root.querySelectorAll('.routine-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.taskId);
        if (state.routineDone.has(id)) {
          state.routineDone.delete(id);
        } else {
          state.routineDone.add(id);
          ble.sendMagicBulletCommand(107, [0], 'ROUTINE_CONTROL: COMPLETE_CURRENT_TASK');
        }
        renderControls();
        renderStageVisual();
      });
    });

    $('btn-start-routine').addEventListener('click', () => {
      ble.sendMagicBulletCommand(123, [], 'START_ROUTINE_MODE');
    });
    $('btn-reset-routine').addEventListener('click', () => {
      state.routineDone.clear();
      ble.sendMagicBulletCommand(107, [2], 'ROUTINE_CONTROL: RETURN_TO_BEGINNING');
      renderControls();
      renderStageVisual();
    });
  }

  $('btn-sync-clock').addEventListener('click', () => {
    const now = new Date();
    // Exact 4 BCD bytes matching FPLumaModel.setCurrentDateTime: [hour, min, sec, weekday(1=Sun..7=Sat)]
    const payload = [
      toBcd(now.getHours()),
      toBcd(now.getMinutes()),
      toBcd(now.getSeconds()),
      toBcd(now.getDay() + 1),
    ];
    ble.sendMagicBulletCommand(48, payload, `SET_CURRENT_DATE (${now.toLocaleTimeString()})`);
  });

  $('ctl-sleepy-time').addEventListener('change', (e) => {
    state.sleepyTime = e.target.value;
    const [h, m] = state.sleepyTime.split(':').map(Number);
    // Exact 14 BCD bytes (7 days: Sun..Sat) matching FPLumaModel.setSleepyTimes
    const payload = [];
    for (let d = 0; d < 7; d++) payload.push(toBcd(h), toBcd(m));
    ble.sendMagicBulletCommand(72, payload, `SET_SLEEPY_TIMES (${state.sleepyTime})`);
  });

  $('ctl-wake-time').addEventListener('change', (e) => {
    state.wakeTime = e.target.value;
    const [h, m] = state.wakeTime.split(':').map(Number);
    // Exact 14 BCD bytes (7 days: Sun..Sat) matching FPLumaModel.setR2RTimes
    const payload = [];
    for (let d = 0; d < 7; d++) payload.push(toBcd(h), toBcd(m));
    ble.sendMagicBulletCommand(70, payload, `SET_R2R_TIMES (${state.wakeTime})`);
  });

  $('ctl-nap-mins').addEventListener('change', (e) => {
    state.napMins = Number(e.target.value);
  });

  $('btn-start-nap').addEventListener('click', () => {
    const napIdx = [0, 15, 30, 45, 60, 75, 90, 105, 120].indexOf(state.napMins);
    ble.sendMagicBulletCommand(77, [napIdx > 0 ? napIdx : 2], `START_NAP_TIME (${state.napMins} min)`);
  });
}

function renderWhisperControls() {
  const root = $('controls-root');
  root.innerHTML = `
    <section class="control-section">
      <div class="section-head">
        <h2>${t('soothingResponse')}</h2>
      </div>
      <div class="control-grid">
        <label class="switch-row">
          <span>${t('crySensor')}</span>
          <input type="checkbox" switch id="ctl-cry-sensor" ${state.crySensorOn ? 'checked' : ''}>
        </label>
        <div class="routine-actions" style="margin-top:0;">
          <button type="button" class="btn-ghost" id="btn-sim-cry">${t('simCry')}</button>
          <button type="button" class="btn-ghost" id="btn-sim-motion">${t('simMotion')}</button>
        </div>
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <h2>${t('lightSection')} &amp; ${t('vibration')}</h2>
      </div>
      <div class="control-grid">
        <label class="switch-row">
          <span>${t('checkLight')}</span>
          <input type="checkbox" switch id="ctl-check-light" ${state.checkLightOn ? 'checked' : ''}>
        </label>
        <label class="switch-row">
          <span>${t('floorLight')}</span>
          <input type="checkbox" switch id="ctl-floor-light" ${state.floorLightOn ? 'checked' : ''}>
        </label>
        <label class="switch-row">
          <span>${t('panelLight')}</span>
          <input type="checkbox" switch id="ctl-panel-light" ${state.panelLightOn ? 'checked' : ''}>
        </label>
        <div class="field">
          <div class="field-label">
            <span>${t('vibration')}</span>
            <strong id="val-vibe">${state.vibeLevel === 0 ? t('off') : state.vibeLevel}</strong>
          </div>
          <input type="range" id="ctl-vibe" class="range-input" min="0" max="3" value="${state.vibeLevel}">
        </div>
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <h2>${t('audioSection')}</h2>
      </div>
      <div class="control-grid">
        <label class="switch-row">
          <span>${t('audioOn')}</span>
          <input type="checkbox" switch id="ctl-w-audio" ${state.audioOn ? 'checked' : ''}>
        </label>
        <div class="field">
          <div class="field-label">
            <span>${t('volume')}</span>
            <strong id="val-w-vol">${state.volume} / 9</strong>
          </div>
          <input type="range" id="ctl-w-vol" class="range-input" min="0" max="9" value="${state.volume}">
        </div>
      </div>
    </section>
  `;

  $('ctl-cry-sensor').addEventListener('change', (e) => {
    state.crySensorOn = e.target.checked;
    ble.sendMagicWandCommand(20576, [state.crySensorOn ? 1 : 0], 'ENABLE_MOTION_DETECTION');
    renderStageVisual();
  });
  $('btn-sim-cry').addEventListener('click', () => ble.sendMagicWandCommand(20592, [1], 'SIMULATE_CRY'));
  $('btn-sim-motion').addEventListener('click', () => ble.sendMagicWandCommand(20593, [1], 'SIMULATE_MOTION'));
  $('ctl-check-light').addEventListener('change', (e) => {
    state.checkLightOn = e.target.checked;
    ble.sendMagicWandCommand(20528, [state.checkLightOn ? 1 : 0], 'SET_CHECK_LIGHT');
    renderStageVisual();
  });
  $('ctl-floor-light').addEventListener('change', (e) => {
    state.floorLightOn = e.target.checked;
    ble.sendMagicWandCommand(20529, [state.floorLightOn ? 1 : 0], 'SET_FLOOR_LIGHT');
  });
  $('ctl-panel-light').addEventListener('change', (e) => {
    state.panelLightOn = e.target.checked;
    ble.sendMagicWandCommand(20530, [state.panelLightOn ? 1 : 0], 'SET_CONTROL_PANEL_LIGHT');
  });
  $('ctl-vibe').addEventListener('input', (e) => {
    state.vibeLevel = Number(e.target.value);
    $('val-vibe').textContent = state.vibeLevel === 0 ? t('off') : String(state.vibeLevel);
  });
  $('ctl-vibe').addEventListener('change', () => {
    ble.sendMagicWandCommand(20544, [state.vibeLevel], `SET_VIBE (${state.vibeLevel})`);
  });
  $('ctl-w-audio').addEventListener('change', (e) => {
    state.audioOn = e.target.checked;
    ble.sendMagicWandCommand(20515, [state.audioOn ? 3 : 0], `CONTROL_AUDIO (${state.audioOn ? 'PLAY' : 'OFF'})`);
  });
  $('ctl-w-vol').addEventListener('input', (e) => {
    state.volume = Number(e.target.value);
    $('val-w-vol').textContent = `${state.volume} / 9`;
    renderStageVisual();
  });
  $('ctl-w-vol').addEventListener('change', () => {
    ble.sendMagicWandCommand(20516, [state.volume], `SET_VOLUME (${state.volume})`);
  });
}

function renderClassicControls() {
  const attrs = state.descriptor?.attributes || {};
  const hasSwing = 'swingSpeed' in attrs || 'motionSpeed' in attrs || 'motion' in attrs;
  const hasVibe = 'vibrationMode' in attrs;
  const hasProjector = 'projectorStatus' in attrs || 'starProjectionSequenceMode' in attrs || 'ledProjectionMode' in attrs;
  const hasNightlight = 'nightLightState' in attrs || 'nightLightStatus' in attrs || 'nightlightMode' in attrs;
  const hasMic = 'microphoneState' in attrs;
  const hasMobile = 'accessoryState' in attrs || 'mobileMode' in attrs || 'mobileActive' in attrs;

  const root = $('controls-root');
  root.innerHTML = `
    ${(hasSwing || hasVibe || hasMobile) ? `
    <section class="control-section">
      <div class="section-head">
        <h2>${t('motionSection')}</h2>
        <span class="section-value">${state.classic.swingSpeed === 0 ? t('off') : `${t('swingSpeed')} ${state.classic.swingSpeed}`}</span>
      </div>
      ${hasSwing ? `
        <div class="field" style="margin-bottom:1rem;">
          <span class="field-label">${t('swingSpeed')}</span>
          <div class="step-strip">
            ${[0, 1, 2, 3, 4, 5, 6].map((s) => `
              <label class="step-option">
                <input type="radio" name="classic-speed" value="${s}" ${state.classic.swingSpeed === s ? 'checked' : ''}>
                <span>${s === 0 ? t('off') : s}</span>
              </label>
            `).join('')}
          </div>
        </div>
      ` : ''}
      <div class="control-grid">
        ${hasMobile ? `
          <label class="switch-row">
            <span>${t('mobileAccessory')}</span>
            <input type="checkbox" switch id="ctl-c-mobile" ${state.classic.accessoryState ? 'checked' : ''}>
          </label>
        ` : ''}
        ${hasVibe ? `
          <label class="switch-row">
            <span>${t('vibration')}</span>
            <input type="checkbox" switch id="ctl-c-vibe" ${state.classic.vibrationMode ? 'checked' : ''}>
          </label>
        ` : ''}
      </div>
    </section>
    ` : ''}

    ${(hasProjector || hasNightlight || hasMic) ? `
    <section class="control-section">
      <div class="section-head">
        <h2>${t('lightSection')}</h2>
      </div>
      <div class="control-grid">
        ${hasNightlight ? `
          <label class="switch-row">
            <span>${t('lightOn')}</span>
            <input type="checkbox" switch id="ctl-c-nightlight" ${state.classic.nightLightState ? 'checked' : ''}>
          </label>
        ` : ''}
        ${hasProjector ? `
          <label class="switch-row">
            <span>${t('projector')}</span>
            <input type="checkbox" switch id="ctl-c-projector" ${state.classic.projectorStatus ? 'checked' : ''}>
          </label>
        ` : ''}
        ${hasMic ? `
          <label class="switch-row">
            <span>${t('microphone')}</span>
            <input type="checkbox" switch id="ctl-c-mic" ${state.classic.microphoneState ? 'checked' : ''}>
          </label>
        ` : ''}
      </div>
    </section>
    ` : ''}

    <section class="control-section">
      <div class="section-head">
        <h2>${t('audioSection')}</h2>
        <span class="section-value">${t('volume')} ${state.classic.volumeLevel}/7</span>
      </div>
      <div class="control-grid">
        <div class="field">
          <label class="field-label" for="ctl-c-sound"><span>${t('audioMode')}</span></label>
          <select id="ctl-c-sound" class="select-input">
            <option value="0" ${state.classic.soundMode === 0 ? 'selected' : ''}>${t('off')}</option>
            <option value="1" ${state.classic.soundMode === 1 ? 'selected' : ''}>${state.lang === 'nl' ? 'Rustgevende muziek' : 'Soothing music'}</option>
            <option value="2" ${state.classic.soundMode === 2 ? 'selected' : ''}>${state.lang === 'nl' ? 'Natuurgeluiden' : 'Nature sounds'}</option>
            <option value="3" ${state.classic.soundMode === 3 ? 'selected' : ''}>${state.lang === 'nl' ? 'Witte ruis' : 'White noise'}</option>
          </select>
        </div>
        <div class="field">
          <div class="field-label">
            <span>${t('volume')}</span>
            <strong id="val-c-vol">${state.classic.volumeLevel} / 7</strong>
          </div>
          <input type="range" id="ctl-c-vol" class="range-input" min="0" max="7" value="${state.classic.volumeLevel}">
        </div>
      </div>
    </section>
  `;

  root.querySelectorAll('input[name="classic-speed"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      state.classic.swingSpeed = Number(radio.value);
      const cmdId = attrs.swingSpeed?.updateCommandId ?? attrs.motionSpeed?.updateCommandId ?? 5;
      ble.sendClassicAttribute(cmdId, state.classic.swingSpeed, 'swingSpeed');
      renderStageVisual();
      renderControls();
    });
  });

  $('ctl-c-mobile')?.addEventListener('change', (e) => {
    state.classic.accessoryState = e.target.checked ? 1 : 0;
    ble.sendClassicAttribute(attrs.accessoryState?.updateCommandId ?? 3, state.classic.accessoryState, 'accessoryState');
  });
  $('ctl-c-vibe')?.addEventListener('change', (e) => {
    state.classic.vibrationMode = e.target.checked ? 1 : 0;
    ble.sendClassicAttribute(attrs.vibrationMode?.updateCommandId ?? 2, state.classic.vibrationMode, 'vibrationMode');
  });
  $('ctl-c-nightlight')?.addEventListener('change', (e) => {
    state.classic.nightLightState = e.target.checked ? 1 : 0;
    ble.sendClassicAttribute(attrs.nightLightState?.updateCommandId ?? 2, state.classic.nightLightState, 'nightLight');
  });
  $('ctl-c-projector')?.addEventListener('change', (e) => {
    state.classic.projectorStatus = e.target.checked ? 1 : 0;
    ble.sendClassicAttribute(attrs.projectorStatus?.updateCommandId ?? 4, state.classic.projectorStatus, 'projector');
  });
  $('ctl-c-mic')?.addEventListener('change', (e) => {
    state.classic.microphoneState = e.target.checked ? 1 : 0;
    ble.sendClassicAttribute(attrs.microphoneState?.updateCommandId ?? 8, state.classic.microphoneState, 'microphone');
  });
  $('ctl-c-sound').addEventListener('change', (e) => {
    state.classic.soundMode = Number(e.target.value);
    ble.sendClassicAttribute(attrs.soundMode?.updateCommandId ?? 6, state.classic.soundMode, 'soundMode');
  });
  $('ctl-c-vol').addEventListener('input', (e) => {
    state.classic.volumeLevel = Number(e.target.value);
    $('val-c-vol').textContent = `${state.classic.volumeLevel} / 7`;
    renderStageVisual();
  });
  $('ctl-c-vol').addEventListener('change', () => {
    ble.sendClassicAttribute(attrs.volumeLevel?.updateCommandId ?? 6, state.classic.volumeLevel, 'volumeLevel');
  });
}

function renderControls() {
  if (state.device.panelType === 'lumalou' || state.device.panelType === 'bunny') {
    renderLumalouOrBunnyControls();
  } else if (state.device.panelType === 'whisper') {
    renderWhisperControls();
  } else {
    renderClassicControls();
  }
}

function renderDeviceMeta() {
  const dev = state.device;
  $('active-device-label').textContent = dev.name[state.lang];
  $('device-heading').textContent = dev.name[state.lang];
  $('device-summary').textContent = dev.summary[state.lang];
  $('spec-code').textContent = dev.code.toUpperCase();
  $('spec-connection').textContent = ble.mode === 'ble' ? t('bleStatus') : t('demoStatus');
  const protoLabel = dev.protocol === 'magic-bullet'
    ? 'MagicBullet · MPID P-256'
    : dev.protocol === 'magic-wand'
      ? 'MagicWand · MPID P-256'
      : 'Classic Smart Connect GATT';
  $('spec-protocol').textContent = protoLabel;
  renderStageVisual();
}

function renderDevicePicker() {
  const grid = $('device-grid');
  grid.innerHTML = DEVICE_CATALOG.map((d) => `
    <button type="button" class="device-option" data-code="${d.code}" aria-current="${d.code === state.device.code ? 'true' : 'false'}">
      <span class="device-option-title">${d.name[state.lang]}</span>
      <span class="device-option-sub">${d.code.toUpperCase()} · ${d.summary[state.lang]}</span>
    </button>
  `).join('');

  grid.querySelectorAll('.device-option').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = btn.dataset.code;
      const picked = DEVICE_CATALOG.find((d) => d.code === code);
      if (picked) {
        state.device = picked;
        ble.selectDemoDevice(code);
        await loadDescriptor(code);
        renderDeviceMeta();
        renderControls();
        renderDevicePicker();
      }
      $('device-picker-dialog').close();
    });
  });
}

function renderBleLogs() {
  const list = $('ble-log-list');
  if (ble.logs.length === 0) {
    list.innerHTML = `<p class="dialog-desc">${state.lang === 'nl' ? 'Nog geen BLE-commando’s verstuurd.' : 'No BLE commands sent yet.'}</p>`;
    return;
  }
  list.innerHTML = ble.logs.map((entry) => `
    <div class="log-entry">
      <span>${entry.ts}</span>
      <span class="log-dir ${entry.direction}">${entry.direction}</span>
      <div>
        <span>${entry.label}</span>
        ${entry.hex ? `<code class="log-hex">${entry.hex}</code>` : ''}
      </div>
    </div>
  `).join('');
}

// Music Player
const audioEl = $('audio-player');

function getFilteredTracks() {
  if (state.musicCategory === 'all') return OFFICIAL_AUDIO_TRACKS;
  return OFFICIAL_AUDIO_TRACKS.filter((tr) => tr.category === state.musicCategory);
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function renderTrackList() {
  const tracks = getFilteredTracks();
  const activeTrack = OFFICIAL_AUDIO_TRACKS[state.currentTrackIndex];
  const catNames = {
    classical: state.lang === 'nl' ? 'Klassiek' : 'Classical',
    lullaby: state.lang === 'nl' ? 'Slaapliedje' : 'Lullaby',
    originals: 'Fisher-Price',
  };

  $('track-list').innerHTML = tracks.map((tr, i) => {
    const isCurrent = activeTrack && activeTrack.id === tr.id;
    return `
      <li class="track-row ${isCurrent ? 'playing' : ''}" data-track-id="${tr.id}">
        <div class="track-left">
          <span class="track-idx">${isCurrent && state.isPlaying ? '▶' : i + 1}</span>
          <span class="track-name">${tr.title}</span>
        </div>
        <span class="track-cat">${catNames[tr.category]}</span>
      </li>
    `;
  }).join('');

  $('track-list').querySelectorAll('.track-row').forEach((row) => {
    row.addEventListener('click', () => {
      const idx = OFFICIAL_AUDIO_TRACKS.findIndex((tr) => tr.id === row.dataset.trackId);
      if (idx !== -1) playTrack(idx);
    });
  });
}

function playTrack(index) {
  state.currentTrackIndex = (index + OFFICIAL_AUDIO_TRACKS.length) % OFFICIAL_AUDIO_TRACKS.length;
  const track = OFFICIAL_AUDIO_TRACKS[state.currentTrackIndex];
  if (audioEl.getAttribute('src') !== track.file) {
    audioEl.src = track.file;
  }
  $('player-title').textContent = track.title;
  audioEl.play().catch(() => {});
  state.isPlaying = true;
  updatePlayIcons();
  renderTrackList();
}

function updatePlayIcons() {
  $('icon-play').hidden = state.isPlaying;
  $('icon-pause').hidden = !state.isPlaying;
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  $('btn-lang').textContent = state.lang.toUpperCase();
  $('tab-device').textContent = t('tabDevice');
  $('tab-music').textContent = t('tabMusic');
  $('ble-btn-text').textContent = ble.mode === 'ble' ? t('disconnectBle') : t('connectBle');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (I18N[state.lang][key]) el.textContent = I18N[state.lang][key];
  });
  renderDeviceMeta();
  renderControls();
  renderDevicePicker();
  renderTrackList();
}

async function init() {
  try {
    const saved = localStorage.getItem('sc_lang');
    if (saved === 'nl' || saved === 'en') {
      state.lang = saved;
    } else if (navigator.language && !navigator.language.toLowerCase().startsWith('nl')) {
      state.lang = 'en';
    }
  } catch {}
  if (!('switch' in HTMLInputElement.prototype)) {
    document.documentElement.classList.add('no-native-switch');
  }
  initDialogLightDismissFallback();

  // Top navigation tabs
  document.querySelectorAll('.main-nav .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      document.querySelectorAll('.main-nav .seg-btn').forEach((b) => {
        b.setAttribute('aria-selected', String(b === btn));
      });
      $('view-device').hidden = state.view !== 'device';
      $('view-music').hidden = state.view !== 'music';
    });
  });

  // Music category tabs
  document.querySelectorAll('#view-music .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.musicCategory = btn.dataset.cat;
      document.querySelectorAll('#view-music .seg-btn').forEach((b) => {
        b.setAttribute('aria-selected', String(b === btn));
      });
      renderTrackList();
    });
  });

  // Master power toggle
  $('toggle-master-power').addEventListener('change', (e) => {
    state.masterPower = e.target.checked;
    if (state.device.protocol === 'magic-bullet') {
      ble.sendMagicBulletCommand(3, [state.masterPower ? 1 : 0], `SET_GLOBAL_ON (${state.masterPower ? 1 : 0})`);
    } else if (state.device.protocol === 'magic-wand') {
      ble.sendMagicWandCommand(20482, [state.masterPower ? 1 : 0], `START_STOP (${state.masterPower ? 1 : 0})`);
    } else {
      ble.sendClassicAttribute(1, state.masterPower ? 1 : 0, 'softPower');
    }
    renderStageVisual();
  });

  // Dialog openers
  $('btn-open-picker').addEventListener('click', () => {
    renderDevicePicker();
    $('device-picker-dialog').showModal();
  });
  $('btn-open-log').addEventListener('click', () => {
    renderBleLogs();
    $('ble-log-dialog').showModal();
  });

  // Language switcher (persisted in localStorage)
  $('btn-lang').addEventListener('click', () => {
    state.lang = state.lang === 'nl' ? 'en' : 'nl';
    try { localStorage.setItem('sc_lang', state.lang); } catch {}
    applyLanguage();
  });

  // Web Bluetooth connect / disconnect
  $('btn-ble-connect').addEventListener('click', async () => {
    if (ble.mode === 'ble') {
      ble.disconnect();
      return;
    }
    try {
      const matched = await ble.connectHardware(false);
      state.device = matched;
      await loadDescriptor(matched.code);
      renderDeviceMeta();
      renderControls();
    } catch (err) {
      if (err?.name !== 'NotFoundError') {
        ble.log('warn', err.message || String(err));
        renderBleLogs();
        $('ble-log-dialog').showModal();
      }
    }
  });

  // Fallback scan button inside BLE log dialog (acceptAllDevices)
  $('btn-ble-scan-all')?.addEventListener('click', async () => {
    $('ble-log-dialog').close();
    try {
      const matched = await ble.connectHardware(true);
      state.device = matched;
      await loadDescriptor(matched.code);
      renderDeviceMeta();
      renderControls();
    } catch (err) {
      if (err?.name !== 'NotFoundError') {
        ble.log('warn', err.message || String(err));
        renderBleLogs();
        $('ble-log-dialog').showModal();
      }
    }
  });

  ble.addEventListener('status', (ev) => {
    const { connected } = ev.detail;
    $('btn-ble-connect').classList.toggle('connected', connected);
    $('ble-btn-text').textContent = connected ? t('disconnectBle') : t('connectBle');
    renderDeviceMeta();
  });

  // Sync real Lumalou / Bunny hardware responses into UI
  ble.addEventListener('magic-response', (ev) => {
    const data = ev.detail;
    if (!data || data.length < 2) return;
    const rspId = data[0];
    const body = data.slice(1);
    if (rspId === 2) {
      // GLOBAL_STATE
      const parsed = parseLumaGlobalState(body);
      if (parsed) {
        state.lightOn = parsed.lightOn;
        state.brightness = Math.min(9, parsed.brightness);
        state.lightColorId = Math.min(9, parsed.lightColorId);
        state.audioOn = parsed.musicOn;
        state.volume = Math.min(9, parsed.volume);
        state.durationId = Math.min(5, parsed.durationId);
        renderDeviceMeta();
        renderControls();
      }
    } else if (rspId === 21) {
      state.volume = Math.min(9, body[0]);
      renderControls();
    } else if (rspId === 22) {
      state.lightOn = body[0] === 1;
      renderDeviceMeta();
      renderControls();
    } else if (rspId === 23) {
      state.brightness = Math.min(9, body[0]);
      renderDeviceMeta();
      renderControls();
    } else if (rspId === 24) {
      state.lightColorId = Math.min(9, body[0]);
      renderDeviceMeta();
      renderControls();
    }
  });

  ble.addEventListener('log', () => {
    if ($('ble-log-dialog').open) renderBleLogs();
  });

  // Audio player wiring
  $('btn-play-pause').addEventListener('click', () => {
    if (!audioEl.getAttribute('src')) {
      playTrack(0);
      return;
    }
    if (audioEl.paused) {
      audioEl.play().catch(() => {});
      state.isPlaying = true;
    } else {
      audioEl.pause();
      state.isPlaying = false;
    }
    updatePlayIcons();
    renderTrackList();
  });

  $('btn-prev-track').addEventListener('click', () => playTrack(state.currentTrackIndex - 1));
  $('btn-next-track').addEventListener('click', () => playTrack(state.currentTrackIndex + 1));

  audioEl.addEventListener('timeupdate', () => {
    const cur = audioEl.currentTime || 0;
    const dur = audioEl.duration || 0;
    $('player-time').textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
    if (dur > 0) $('player-seek').value = String(Math.round((cur / dur) * 100));
  });

  audioEl.addEventListener('ended', () => playTrack(state.currentTrackIndex + 1));

  $('player-seek').addEventListener('input', (e) => {
    if (audioEl.duration) {
      audioEl.currentTime = (Number(e.target.value) / 100) * audioEl.duration;
    }
  });

  $('music-timer-select').addEventListener('change', (e) => {
    const mins = Number(e.target.value);
    clearInterval(state.sleepTimerInterval);
    if (mins <= 0) {
      state.sleepTimerEnd = null;
      $('music-timer-remaining').hidden = true;
      return;
    }
    state.sleepTimerEnd = Date.now() + mins * 60 * 1000;
    $('music-timer-remaining').hidden = false;
    const tick = () => {
      const left = Math.max(0, Math.round((state.sleepTimerEnd - Date.now()) / 1000));
      $('music-timer-remaining').textContent = formatTime(left);
      if (left <= 0) {
        clearInterval(state.sleepTimerInterval);
        audioEl.pause();
        state.isPlaying = false;
        updatePlayIcons();
        renderTrackList();
        $('music-timer-select').value = '0';
        $('music-timer-remaining').hidden = true;
      }
    };
    tick();
    state.sleepTimerInterval = setInterval(tick, 1000);
  });

  // Initial load
  await loadDescriptor(state.device.code);
  ble.log('info', 'Smart Connect Web gestart (16 apparaten & 29 originele audiotracks geladen)');
  applyLanguage();
}

init();
