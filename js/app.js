import {
  DEVICE_CATALOG,
  LUMA_LIGHT_COLORS,
  LUMA_AUDIO_MODES,
  LUMA_TASKS,
  DURATION_OPTIONS,
  LIGHT_DURATION_OPTIONS,
  ALARM_OFFSET_OPTIONS,
  ALARM_SFX_OPTIONS,
  NAP_DURATION_OPTIONS,
  WEEKDAYS,
  LUMA_BUILTIN_SONGS,
  OFFICIAL_AUDIO_TRACKS,
} from './devices-catalog.js';
import { SmartConnectBLE } from './ble-engine.js';
import {
  toBcd,
  reduceLowNibbles,
  encodeDayRoutineBytes,
  parseLumaGlobalState,
} from './mpid-crypto.js';

const I18N = {
  nl: {
    tabDevice: 'Bediening',
    tabMusic: 'Slaapliedjes (29)',
    connectBle: 'Verbind Bluetooth',
    disconnectBle: 'Verbonden · Verbreek',
    connection: 'Verbinding',
    protocol: 'Protocol',
    productCode: 'Modelcode',
    offlineLabel: 'Offline app',
    offlineReady: 'Offline klaar',
    offlineActive: 'Offline modus (lokaal)',
    offlineInstalling: 'Cache voorbereiden…',
    installApp: 'Installeer app',
    cacheAudio: 'Bewaar 29 nummers offline',
    cacheAudioDone: 'Alle 29 nummers offline beschikbaar',
    cacheAudioBusy: 'Opslaan voor offline…',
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
    // Subtabs
    subSoother: 'Licht & geluid',
    subRoutines: 'Routines',
    subSchedule: 'Slaaptrainer & wekker',
    subClock: 'Klok & tijd',
    // Light & Sound
    lightSection: 'Nachtlamp & lichtkleur',
    brightness: 'Helderheid',
    lightOn: 'Nachtlamp ingeschakeld',
    lightDuration: 'Lichtduur',
    audioSection: 'Geluid & muziek',
    audioOn: 'Geluid afspelen',
    audioMode: 'Geluidsmodus',
    volume: 'Volume',
    duration: 'Speelduur',
    customPlaylist: 'Eigen afspeellijst op apparaat (max. 12 nummers)',
    savePlaylist: 'Afspeellijst naar apparaat sturen',
    // Routines
    routineSection: 'Bedtijdroutines per dag',
    routineModeOn: 'Routine-modus ingeschakeld',
    routineStartTime: 'Starttijd routine',
    routineDayActive: 'Routine actief op deze dag',
    saveDayRoutine: 'Dag opslaan naar Lumalou',
    copyAllDays: 'Kopieer naar alle 7 dagen',
    liveRoutineControl: 'Live bediening tijdens routine',
    startRoutine: 'Start routine',
    completeTask: 'Taak voltooien (★)',
    prevTask: 'Vorige taak',
    restartRoutine: 'Opnieuw beginnen',
    finishAllTasks: 'Alles voltooien',
    cancelRoutine: 'Annuleren',
    routineAudioSection: 'Routine-muziek & sterbeloningen',
    routineMusic: 'Muziek tijdens routine',
    taskRewardSfx: 'Beloningsgeluid per taak',
    routineRewardSfx: 'Feestgeluid na alle taken',
    routineVolume: 'Routine-volume',
    // Sleep trainer & Alarms
    scheduleSection: 'Slaaptrainer & wekker per dag',
    r2rEnable: 'Slaaptrainer (Ready to Rise) actief',
    colDay: 'Dag',
    colBedtime: 'Bedtijd',
    colWake: 'Opstaan',
    colAlarm: 'Wekker',
    alarmSound: 'Wekkergeluid',
    saveSchedule: 'Schema & wekkers opslaan',
    copyMonToWeekdays: 'Maandag → werkdagen',
    napSection: 'Dutjes (Nap Time)',
    napDuration: 'Duur van dutje',
    napAlarm: 'Dutjeswekker',
    startNap: 'Start dutje',
    stopNap: 'Stop dutje',
    // Clock & Time
    clockSection: 'Klokdisplay op Lumalou',
    clockDisplayOn: 'Klokdisplay weergeven',
    clockBrightness: 'Helderheid klok',
    clockFormat: 'Tijdnotatie',
    clock12h: '12-uurs (AM/PM)',
    clock24h: '24-uurs',
    saveClock: 'Klokinstellingen opslaan',
    timeSyncSection: 'Tijd & datum instellen',
    syncNow: 'Synchroniseer met huidige tijd',
    manualTime: 'Handmatige tijd',
    manualDay: 'Weekdag',
    sendManualTime: 'Handmatige tijd instellen',
    refreshDevice: 'Status ophalen van apparaat',
    // Other devices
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
  },
  en: {
    tabDevice: 'Controls',
    tabMusic: 'Lullabies (29)',
    connectBle: 'Connect Bluetooth',
    disconnectBle: 'Connected · Disconnect',
    connection: 'Connection',
    protocol: 'Protocol',
    productCode: 'Model code',
    offlineLabel: 'Offline app',
    offlineReady: 'Offline ready',
    offlineActive: 'Offline mode (cached)',
    offlineInstalling: 'Preparing cache…',
    installApp: 'Install app',
    cacheAudio: 'Save 29 tracks offline',
    cacheAudioDone: 'All 29 tracks cached offline',
    cacheAudioBusy: 'Saving offline…',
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
    // Subtabs
    subSoother: 'Light & sound',
    subRoutines: 'Routines',
    subSchedule: 'Sleep trainer & alarm',
    subClock: 'Clock & time',
    // Light & Sound
    lightSection: 'Nightlight & color',
    brightness: 'Brightness',
    lightOn: 'Nightlight enabled',
    lightDuration: 'Light duration',
    audioSection: 'Sound & music',
    audioOn: 'Play audio',
    audioMode: 'Audio mode',
    volume: 'Volume',
    duration: 'Duration',
    customPlaylist: 'Custom device playlist (max 12 songs)',
    savePlaylist: 'Send playlist to device',
    // Routines
    routineSection: 'Daily bedtime routines',
    routineModeOn: 'Routine mode enabled',
    routineStartTime: 'Routine start time',
    routineDayActive: 'Routine active on this day',
    saveDayRoutine: 'Save day to Lumalou',
    copyAllDays: 'Copy to all 7 days',
    liveRoutineControl: 'Live routine controls',
    startRoutine: 'Start routine',
    completeTask: 'Complete task (★)',
    prevTask: 'Previous task',
    restartRoutine: 'Restart routine',
    finishAllTasks: 'Complete all',
    cancelRoutine: 'Cancel',
    routineAudioSection: 'Routine music & star rewards',
    routineMusic: 'Music during routine',
    taskRewardSfx: 'Task reward sound',
    routineRewardSfx: 'Routine completion sound',
    routineVolume: 'Routine volume',
    // Sleep trainer & Alarms
    scheduleSection: 'Sleep trainer & daily alarms',
    r2rEnable: 'Ready to Rise sleep trainer enabled',
    colDay: 'Day',
    colBedtime: 'Bedtime',
    colWake: 'Wake time',
    colAlarm: 'Alarm',
    alarmSound: 'Alarm sound',
    saveSchedule: 'Save schedule & alarms',
    copyMonToWeekdays: 'Monday → weekdays',
    napSection: 'Nap Time',
    napDuration: 'Nap duration',
    napAlarm: 'Nap alarm',
    startNap: 'Start nap',
    stopNap: 'Stop nap',
    // Clock & Time
    clockSection: 'Lumalou clock display',
    clockDisplayOn: 'Show clock display',
    clockBrightness: 'Clock brightness',
    clockFormat: 'Time format',
    clock12h: '12-hour (AM/PM)',
    clock24h: '24-hour',
    saveClock: 'Save clock settings',
    timeSyncSection: 'Date & time settings',
    syncNow: 'Sync with current time',
    manualTime: 'Manual time',
    manualDay: 'Day of week',
    sendManualTime: 'Set manual time',
    refreshDevice: 'Refresh status from device',
    // Other devices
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
  },
};

const ble = new SmartConnectBLE();

function defaultWeekSchedule() {
  return WEEKDAYS.map((d) => ({
    enabled: true,
    bedtime: '19:30',
    waketime: d.idx === 0 || d.idx === 6 ? '07:30' : '07:00',
    alarmId: 0, // 0 = Active at wake time, 9 = Off
  }));
}

function defaultWeekRoutines() {
  return WEEKDAYS.map(() => ({
    enabled: true,
    startTime: '19:00',
    tasks: [1, 2, 3, 7], // Pajamas, Bath, Brush teeth, Book
  }));
}

const state = {
  lang: 'nl',
  view: 'device',
  lumaTab: 'soother', // 'soother' | 'routines' | 'schedule' | 'clock'
  device: DEVICE_CATALOG[0],
  descriptor: null,
  masterPower: true,
  // Lumalou & Bunny soother
  lightOn: true,
  lightColorId: 0,
  brightness: 6,
  lightDurationId: 1,
  audioOn: false,
  audioMode: 0,
  volume: 5,
  durationId: 1,
  customPlaylist: [1, 3, 7, 8, 10, 14],
  // Lumalou routines
  routineModeOn: true,
  selectedRoutineDay: 1, // Monday
  weekRoutines: defaultWeekRoutines(),
  routineCompletedCount: 2,
  routineMusicOn: true,
  taskRewardSfxOn: true,
  routineRewardSfxOn: true,
  routineVolume: 6,
  // Lumalou & Bunny sleep trainer & alarms
  r2rEnabled: true,
  weekSchedule: defaultWeekSchedule(),
  alarmSfxId: 0,
  napDurationId: 3, // 45 min
  napAlarmId: 0, // At wake time
  // Lumalou clock
  clockDisplayOn: true,
  clockBrightness: 5,
  clock24h: true,
  manualTime: '19:30',
  manualWeekday: new Date().getDay(),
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
  },
  // Music player state
  musicCategory: 'all',
  currentTrackIndex: 0,
  isPlaying: false,
  sleepTimerEnd: null,
  sleepTimerInterval: null,
};

function savePrefs() {
  try {
    localStorage.setItem('sc_prefs_v2', JSON.stringify({
      weekSchedule: state.weekSchedule,
      weekRoutines: state.weekRoutines,
      alarmSfxId: state.alarmSfxId,
      customPlaylist: state.customPlaylist,
      clockDisplayOn: state.clockDisplayOn,
      clockBrightness: state.clockBrightness,
      clock24h: state.clock24h,
      r2rEnabled: state.r2rEnabled,
      routineModeOn: state.routineModeOn,
      routineMusicOn: state.routineMusicOn,
      taskRewardSfxOn: state.taskRewardSfxOn,
      routineRewardSfxOn: state.routineRewardSfxOn,
      routineVolume: state.routineVolume,
      napDurationId: state.napDurationId,
      napAlarmId: state.napAlarmId,
    }));
  } catch {}
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem('sc_prefs_v2');
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved.weekSchedule) && saved.weekSchedule.length === 7) state.weekSchedule = saved.weekSchedule;
    if (Array.isArray(saved.weekRoutines) && saved.weekRoutines.length === 7) state.weekRoutines = saved.weekRoutines;
    if (Array.isArray(saved.customPlaylist)) state.customPlaylist = saved.customPlaylist;
    for (const k of [
      'alarmSfxId', 'clockDisplayOn', 'clockBrightness', 'clock24h',
      'r2rEnabled', 'routineModeOn', 'routineMusicOn', 'taskRewardSfxOn',
      'routineRewardSfxOn', 'routineVolume', 'napDurationId', 'napAlarmId',
    ]) {
      if (saved[k] !== undefined) state[k] = saved[k];
    }
  } catch {}
}

const t = (key) => I18N[state.lang][key] || key;
const $ = (id) => document.getElementById(id);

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
  } catch {}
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
    const dayRoutine = state.weekRoutines[state.selectedRoutineDay];
    const totalTasks = dayRoutine?.tasks?.length || 4;
    const stars = Math.min(state.routineCompletedCount, totalTasks);
    const nowStr = new Date().toLocaleTimeString(state.lang === 'nl' ? 'nl-NL' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: !state.clock24h,
    });
    statusText = state.masterPower
      ? `${color[state.lang]} · ${Math.round((state.brightness / 9) * 100)}%${state.clockDisplayOn ? ` · ${nowStr}` : ''}`
      : t('off');
    svgMarkup = `
      <svg class="stage-svg" viewBox="0 0 160 130" aria-hidden="true">
        <path d="M44 96h74c15 0 27-11.5 27-26 0-13.2-9.8-24.2-22.8-25.8C118.8 25.5 102.5 12 83 12c-20.5 0-37.3 14.9-40.3 34.5C27.2 48.5 15 61.4 15 77c0 10.5 8.5 19 19 19h10z"
          fill="${state.masterPower && state.lightOn ? color.hex : '#2a3756'}" fill-opacity="${state.masterPower && state.lightOn ? 0.28 : 0.45}"
          stroke="${state.masterPower && state.lightOn ? color.hex : '#6f82a8'}" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="66" cy="62" r="4" fill="#f3efe6"/>
        <circle cx="98" cy="62" r="4" fill="#f3efe6"/>
        <path d="M72 74c3.5 4.2 12.5 4.2 16 0" fill="none" stroke="#f3efe6" stroke-width="3" stroke-linecap="round"/>
        <text x="80" y="118" text-anchor="middle" fill="#f4b956" font-size="14" font-weight="700">${'★'.repeat(stars)}${'☆'.repeat(Math.max(0, Math.min(totalTasks, 6) - stars))}</text>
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
  if (!isLuma && (state.lumaTab === 'routines' || state.lumaTab === 'clock')) {
    state.lumaTab = 'soother';
  }

  const tabs = isLuma
    ? [
        { id: 'soother', label: t('subSoother') },
        { id: 'routines', label: t('subRoutines') },
        { id: 'schedule', label: t('subSchedule') },
        { id: 'clock', label: t('subClock') },
      ]
    : [
        { id: 'soother', label: t('subSoother') },
        { id: 'schedule', label: t('subSchedule') },
      ];

  const root = $('controls-root');
  const tabBarHtml = `
    <div class="subtab-bar" role="tablist">
      ${tabs.map((tb) => `
        <button type="button" role="tab" class="subtab-btn" data-subtab="${tb.id}" aria-selected="${state.lumaTab === tb.id}">${tb.label}</button>
      `).join('')}
    </div>
  `;

  let bodyHtml = '';

  if (state.lumaTab === 'soother') {
    const colors = isLuma ? LUMA_LIGHT_COLORS : LUMA_LIGHT_COLORS.slice(0, 4);
    const audioModes = isLuma ? LUMA_AUDIO_MODES : LUMA_AUDIO_MODES.slice(0, 5);
    bodyHtml = `
      <section class="control-section">
        <div class="section-head">
          <h2>${t('lightSection')}</h2>
          <span class="section-value">${Math.round((state.brightness / 9) * 100)}%</span>
        </div>
        <div class="control-grid" style="margin-bottom:1rem;">
          <label class="switch-row">
            <span>${t('lightOn')}</span>
            <input type="checkbox" switch id="ctl-light-on" ${state.lightOn ? 'checked' : ''}>
          </label>
          ${isLuma ? `
            <div class="field">
              <label class="field-label" for="ctl-light-dur"><span>${t('lightDuration')}</span></label>
              <select id="ctl-light-dur" class="select-input">
                ${LIGHT_DURATION_OPTIONS.map((d) => `<option value="${d.id}" ${state.lightDurationId === d.id ? 'selected' : ''}>${d[state.lang]}</option>`).join('')}
              </select>
            </div>
          ` : ''}
        </div>
        <div class="color-swatches">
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
          <label class="switch-row">
            <span>${t('audioOn')}</span>
            <input type="checkbox" switch id="ctl-audio-on" ${state.audioOn ? 'checked' : ''}>
          </label>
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

      <section class="control-section">
        <div class="section-head">
          <h2>${t('customPlaylist')}</h2>
          <span class="section-value">${state.customPlaylist.length} / 12</span>
        </div>
        <div class="playlist-grid">
          ${LUMA_BUILTIN_SONGS.map((s) => {
            const idx = state.customPlaylist.indexOf(s.id);
            const active = idx !== -1;
            return `
              <button type="button" class="song-chip" data-song-id="${s.id}" aria-pressed="${active}">
                <span>${s.title}</span>
                <span class="tabular">${active ? idx + 1 : '+'}</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="routine-actions">
          <button type="button" class="btn-primary" id="btn-save-playlist">${t('savePlaylist')}</button>
        </div>
      </section>
    `;
  } else if (state.lumaTab === 'routines') {
    const dayObj = WEEKDAYS[state.selectedRoutineDay];
    const dayRoutine = state.weekRoutines[state.selectedRoutineDay];
    bodyHtml = `
      <section class="control-section">
        <div class="section-head">
          <h2>${t('liveRoutineControl')}</h2>
          <span class="section-value">★ ${state.routineCompletedCount} / ${dayRoutine.tasks.length}</span>
        </div>
        <div class="field" style="margin-bottom:1rem;">
          <label class="switch-row">
            <span>${t('routineModeOn')}</span>
            <input type="checkbox" switch id="ctl-routine-mode" ${state.routineModeOn ? 'checked' : ''}>
          </label>
        </div>
        <div class="routine-actions" style="margin-top:0;">
          <button type="button" class="btn-primary" id="btn-start-routine">${t('startRoutine')}</button>
          <button type="button" class="btn-ghost" id="btn-complete-task">${t('completeTask')}</button>
          <button type="button" class="btn-ghost" id="btn-prev-task">${t('prevTask')}</button>
          <button type="button" class="btn-ghost" id="btn-restart-routine">${t('restartRoutine')}</button>
          <button type="button" class="btn-ghost" id="btn-finish-routine">${t('finishAllTasks')}</button>
          <button type="button" class="btn-ghost" id="btn-cancel-routine">${t('cancelRoutine')}</button>
        </div>
      </section>

      <section class="control-section">
        <div class="section-head">
          <h2>${t('routineSection')}</h2>
          <span class="section-value">${state.lang === 'nl' ? dayObj.nl : dayObj.en}</span>
        </div>
        <div class="day-pills">
          ${WEEKDAYS.map((d) => `
            <button type="button" class="day-pill" data-rday="${d.idx}" aria-pressed="${state.selectedRoutineDay === d.idx}">
              ${state.lang === 'nl' ? d.shortNl : d.shortEn}
            </button>
          `).join('')}
        </div>
        <div class="control-grid" style="margin-bottom:1rem;">
          <label class="switch-row">
            <span>${t('routineDayActive')}</span>
            <input type="checkbox" switch id="ctl-rday-enabled" ${dayRoutine.enabled ? 'checked' : ''}>
          </label>
          <div class="field">
            <label class="field-label" for="ctl-rday-time"><span>${t('routineStartTime')}</span></label>
            <input type="time" id="ctl-rday-time" class="time-input" value="${dayRoutine.startTime}">
          </div>
        </div>
        <div class="routine-list">
          ${LUMA_TASKS.map((task) => {
            const idx = dayRoutine.tasks.indexOf(task.id);
            const active = idx !== -1;
            return `
              <button type="button" class="routine-item ${active ? 'done' : ''}" data-rtask-id="${task.id}">
                <span>${task.icon} ${task[state.lang]}</span>
                <span class="routine-star tabular">${active ? `#${idx + 1}` : '+'}</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="routine-actions">
          <button type="button" class="btn-primary" id="btn-save-day-routine">${t('saveDayRoutine')}</button>
          <button type="button" class="btn-ghost" id="btn-copy-all-routines">${t('copyAllDays')}</button>
        </div>
      </section>

      <section class="control-section">
        <div class="section-head">
          <h2>${t('routineAudioSection')}</h2>
        </div>
        <div class="control-grid">
          <label class="switch-row">
            <span>${t('routineMusic')}</span>
            <input type="checkbox" switch id="ctl-rmusic" ${state.routineMusicOn ? 'checked' : ''}>
          </label>
          <label class="switch-row">
            <span>${t('taskRewardSfx')}</span>
            <input type="checkbox" switch id="ctl-rtask-sfx" ${state.taskRewardSfxOn ? 'checked' : ''}>
          </label>
          <label class="switch-row">
            <span>${t('routineRewardSfx')}</span>
            <input type="checkbox" switch id="ctl-rcomplete-sfx" ${state.routineRewardSfxOn ? 'checked' : ''}>
          </label>
          <div class="field">
            <div class="field-label">
              <span>${t('routineVolume')}</span>
              <strong id="val-rvol">${state.routineVolume} / 9</strong>
            </div>
            <input type="range" id="ctl-rvol" class="range-input" min="0" max="9" value="${state.routineVolume}">
          </div>
        </div>
      </section>
    `;
  } else if (state.lumaTab === 'schedule') {
    bodyHtml = `
      <section class="control-section">
        <div class="section-head">
          <h2>${t('scheduleSection')}</h2>
          <button type="button" class="btn-ghost" id="btn-copy-mon-weekdays">${t('copyMonToWeekdays')}</button>
        </div>
        <div class="control-grid" style="margin-bottom:1rem;">
          <label class="switch-row">
            <span>${t('r2rEnable')}</span>
            <input type="checkbox" switch id="ctl-r2r-enable" ${state.r2rEnabled ? 'checked' : ''}>
          </label>
          <div class="field">
            <label class="field-label" for="ctl-alarm-sfx"><span>${t('alarmSound')}</span></label>
            <select id="ctl-alarm-sfx" class="select-input">
              ${ALARM_SFX_OPTIONS.map((a) => `<option value="${a.id}" ${state.alarmSfxId === a.id ? 'selected' : ''}>${a[state.lang]}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="schedule-head">
          <span>${t('colDay')}</span>
          <span>${t('colBedtime')}</span>
          <span>${t('colWake')}</span>
          <span>${t('colAlarm')}</span>
        </div>
        <div class="schedule-table">
          ${WEEKDAYS.map((d) => {
            const row = state.weekSchedule[d.idx];
            return `
              <div class="schedule-row ${row.enabled ? '' : 'disabled'}" data-sday="${d.idx}">
                <label class="schedule-day-toggle">
                  <input type="checkbox" class="sday-enable" ${row.enabled ? 'checked' : ''}>
                  <span>${state.lang === 'nl' ? d.nl : d.en}</span>
                </label>
                <input type="time" class="time-input sday-bed" value="${row.bedtime}" aria-label="${t('colBedtime')} ${d.nl}">
                <input type="time" class="time-input sday-wake" value="${row.waketime}" aria-label="${t('colWake')} ${d.nl}">
                <select class="select-input sday-alarm" aria-label="${t('colAlarm')} ${d.nl}">
                  ${ALARM_OFFSET_OPTIONS.map((o) => `<option value="${o.id}" ${row.alarmId === o.id ? 'selected' : ''}>${o[state.lang]}</option>`).join('')}
                </select>
              </div>
            `;
          }).join('')}
        </div>

        <div class="routine-actions">
          <button type="button" class="btn-primary" id="btn-save-schedule">${t('saveSchedule')}</button>
        </div>
      </section>

      <section class="control-section">
        <div class="section-head">
          <h2>${t('napSection')}</h2>
        </div>
        <div class="control-grid">
          <div class="field">
            <label class="field-label" for="ctl-nap-dur"><span>${t('napDuration')}</span></label>
            <select id="ctl-nap-dur" class="select-input">
              ${NAP_DURATION_OPTIONS.map((n) => `<option value="${n.id}" ${state.napDurationId === n.id ? 'selected' : ''}>${n[state.lang]}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="ctl-nap-alarm"><span>${t('napAlarm')}</span></label>
            <select id="ctl-nap-alarm" class="select-input">
              ${ALARM_OFFSET_OPTIONS.map((o) => `<option value="${o.id}" ${state.napAlarmId === o.id ? 'selected' : ''}>${o[state.lang]}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="routine-actions">
          <button type="button" class="btn-primary" id="btn-start-nap">${t('startNap')}</button>
          <button type="button" class="btn-ghost" id="btn-stop-nap">${t('stopNap')}</button>
        </div>
      </section>
    `;
  } else if (state.lumaTab === 'clock') {
    bodyHtml = `
      <section class="control-section">
        <div class="section-head">
          <h2>${t('clockSection')}</h2>
          <span class="section-value">${state.clock24h ? '24h' : '12h'}</span>
        </div>
        <div class="control-grid">
          <label class="switch-row">
            <span>${t('clockDisplayOn')}</span>
            <input type="checkbox" switch id="ctl-clock-on" ${state.clockDisplayOn ? 'checked' : ''}>
          </label>
          <div class="field">
            <label class="field-label" for="ctl-clock-fmt"><span>${t('clockFormat')}</span></label>
            <select id="ctl-clock-fmt" class="select-input">
              <option value="0" ${!state.clock24h ? 'selected' : ''}>${t('clock12h')}</option>
              <option value="1" ${state.clock24h ? 'selected' : ''}>${t('clock24h')}</option>
            </select>
          </div>
          <div class="field">
            <div class="field-label">
              <span>${t('clockBrightness')}</span>
              <strong id="val-clock-bright">${state.clockBrightness} / 9</strong>
            </div>
            <input type="range" id="ctl-clock-bright" class="range-input" min="0" max="9" value="${state.clockBrightness}">
          </div>
        </div>
        <div class="routine-actions">
          <button type="button" class="btn-primary" id="btn-save-clock">${t('saveClock')}</button>
        </div>
      </section>

      <section class="control-section">
        <div class="section-head">
          <h2>${t('timeSyncSection')}</h2>
          <button type="button" class="btn-ghost" id="btn-refresh-device">${t('refreshDevice')}</button>
        </div>
        <div class="control-grid">
          <div class="field">
            <label class="field-label" for="ctl-manual-time"><span>${t('manualTime')}</span></label>
            <input type="time" id="ctl-manual-time" class="time-input" value="${state.manualTime}">
          </div>
          <div class="field">
            <label class="field-label" for="ctl-manual-day"><span>${t('manualDay')}</span></label>
            <select id="ctl-manual-day" class="select-input">
              ${WEEKDAYS.map((d) => `<option value="${d.idx}" ${state.manualWeekday === d.idx ? 'selected' : ''}>${state.lang === 'nl' ? d.nl : d.en}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="routine-actions">
          <button type="button" class="btn-primary" id="btn-sync-clock">${t('syncNow')}</button>
          <button type="button" class="btn-ghost" id="btn-send-manual-time">${t('sendManualTime')}</button>
        </div>
      </section>
    `;
  }

  root.innerHTML = tabBarHtml + bodyHtml;

  // Bind subtabs
  root.querySelectorAll('.subtab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lumaTab = btn.dataset.subtab;
      renderControls();
    });
  });

  // Bind controls for active subtab
  if (state.lumaTab === 'soother') {
    $('ctl-light-on').addEventListener('change', (e) => {
      state.lightOn = e.target.checked;
      if (state.lightOn) {
        ble.sendMagicBulletCommand(60, [state.lightColorId], `SET_LIGHT_COLOR (${state.lightColorId})`);
      } else {
        ble.sendMagicBulletCommand(62, [], 'TURN_OFF_CLOUD_BACKLIGHT');
      }
      renderStageVisual();
    });

    $('ctl-light-dur')?.addEventListener('change', (e) => {
      state.lightDurationId = Number(e.target.value);
      ble.sendMagicBulletCommand(108, [state.lightDurationId], `SET_SOOTHER_MODE_LIGHT_DURATION (${state.lightDurationId})`);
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

    root.querySelectorAll('.song-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const songId = Number(btn.dataset.songId);
        const idx = state.customPlaylist.indexOf(songId);
        if (idx !== -1) {
          state.customPlaylist.splice(idx, 1);
        } else if (state.customPlaylist.length < 12) {
          state.customPlaylist.push(songId);
        }
        savePrefs();
        renderControls();
      });
    });

    $('btn-save-playlist').addEventListener('click', () => {
      const payload = new Array(12).fill(0);
      state.customPlaylist.slice(0, 12).forEach((id, i) => { payload[i] = id; });
      ble.sendMagicBulletCommand(64, payload, `SET_MUSIC_PLAYLIST (${state.customPlaylist.length} songs)`);
    });
  } else if (state.lumaTab === 'routines') {
    const dayRoutine = state.weekRoutines[state.selectedRoutineDay];
    const dayMeta = WEEKDAYS[state.selectedRoutineDay];

    $('ctl-routine-mode').addEventListener('change', (e) => {
      state.routineModeOn = e.target.checked;
      savePrefs();
      ble.sendMagicBulletCommand(88, [state.routineModeOn ? 1 : 0], `SET_ROUTINE_MODE_STATUS (${state.routineModeOn ? 1 : 0})`);
    });

    $('btn-start-routine').addEventListener('click', () => {
      state.routineCompletedCount = 0;
      ble.sendMagicBulletCommand(123, [], 'START_ROUTINE_MODE');
      renderStageVisual();
      renderControls();
    });
    $('btn-complete-task').addEventListener('click', () => {
      state.routineCompletedCount = Math.min(dayRoutine.tasks.length, state.routineCompletedCount + 1);
      ble.sendMagicBulletCommand(107, [0], 'ROUTINE_CONTROL: COMPLETE_CURRENT_TASK');
      renderStageVisual();
      renderControls();
    });
    $('btn-prev-task').addEventListener('click', () => {
      state.routineCompletedCount = Math.max(0, state.routineCompletedCount - 1);
      ble.sendMagicBulletCommand(107, [1], 'ROUTINE_CONTROL: RETURN_TO_PREVIOUS_TASK');
      renderStageVisual();
      renderControls();
    });
    $('btn-restart-routine').addEventListener('click', () => {
      state.routineCompletedCount = 0;
      ble.sendMagicBulletCommand(107, [2], 'ROUTINE_CONTROL: RETURN_TO_BEGINNING');
      renderStageVisual();
      renderControls();
    });
    $('btn-finish-routine').addEventListener('click', () => {
      state.routineCompletedCount = dayRoutine.tasks.length;
      ble.sendMagicBulletCommand(107, [3], 'ROUTINE_CONTROL: COMPLETE_TASK_SEQUENCE');
      renderStageVisual();
      renderControls();
    });
    $('btn-cancel-routine').addEventListener('click', () => {
      ble.sendMagicBulletCommand(107, [4], 'ROUTINE_CONTROL: CANCEL_ROUTINE');
    });

    root.querySelectorAll('.day-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedRoutineDay = Number(btn.dataset.rday);
        renderControls();
        renderStageVisual();
      });
    });

    $('ctl-rday-enabled').addEventListener('change', (e) => {
      dayRoutine.enabled = e.target.checked;
      savePrefs();
    });
    $('ctl-rday-time').addEventListener('change', (e) => {
      dayRoutine.startTime = e.target.value;
      savePrefs();
    });

    root.querySelectorAll('.routine-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const taskId = Number(btn.dataset.rtaskId);
        const idx = dayRoutine.tasks.indexOf(taskId);
        if (idx !== -1) {
          dayRoutine.tasks.splice(idx, 1);
        } else {
          dayRoutine.tasks.push(taskId);
        }
        savePrefs();
        renderControls();
        renderStageVisual();
      });
    });

    $('btn-save-day-routine').addEventListener('click', () => {
      const payload = encodeDayRoutineBytes(dayRoutine.enabled ? dayRoutine.startTime : null, dayRoutine.tasks);
      ble.sendMagicBulletCommand(dayMeta.cmd, payload, `SET_${dayMeta.en.toUpperCase()}_ROUTINE`);
    });

    $('btn-copy-all-routines').addEventListener('click', async () => {
      for (let i = 0; i < 7; i++) {
        state.weekRoutines[i] = {
          enabled: dayRoutine.enabled,
          startTime: dayRoutine.startTime,
          tasks: [...dayRoutine.tasks],
        };
        const payload = encodeDayRoutineBytes(dayRoutine.enabled ? dayRoutine.startTime : null, dayRoutine.tasks);
        await ble.sendMagicBulletCommand(WEEKDAYS[i].cmd, payload, `SET_${WEEKDAYS[i].en.toUpperCase()}_ROUTINE`);
      }
      savePrefs();
    });

    const sendRoutineAudio = () => {
      savePrefs();
      const packed = reduceLowNibbles([
        state.routineMusicOn ? 1 : 0,
        state.taskRewardSfxOn ? 1 : 0,
        state.routineRewardSfxOn ? 1 : 0,
      ]);
      ble.sendMagicBulletCommand(105, packed, 'SET_ROUTINE_MUSIC_STATUS');
    };
    $('ctl-rmusic').addEventListener('change', (e) => { state.routineMusicOn = e.target.checked; sendRoutineAudio(); });
    $('ctl-rtask-sfx').addEventListener('change', (e) => { state.taskRewardSfxOn = e.target.checked; sendRoutineAudio(); });
    $('ctl-rcomplete-sfx').addEventListener('change', (e) => { state.routineRewardSfxOn = e.target.checked; sendRoutineAudio(); });
    $('ctl-rvol').addEventListener('input', (e) => {
      state.routineVolume = Number(e.target.value);
      $('val-rvol').textContent = `${state.routineVolume} / 9`;
    });
    $('ctl-rvol').addEventListener('change', () => {
      savePrefs();
      ble.sendMagicBulletCommand(119, [state.routineVolume], `SET_ROUTINE_MODE_VOLUME (${state.routineVolume})`);
    });
  } else if (state.lumaTab === 'schedule') {
    $('ctl-r2r-enable').addEventListener('change', (e) => {
      state.r2rEnabled = e.target.checked;
      savePrefs();
      ble.sendMagicBulletCommand(68, [state.r2rEnabled ? 1 : 0], `SET_R2R_STATUS (${state.r2rEnabled ? 1 : 0})`);
    });

    $('ctl-alarm-sfx').addEventListener('change', (e) => {
      state.alarmSfxId = Number(e.target.value);
      savePrefs();
    });

    root.querySelectorAll('.schedule-row').forEach((rowEl) => {
      const idx = Number(rowEl.dataset.sday);
      const row = state.weekSchedule[idx];
      rowEl.querySelector('.sday-enable').addEventListener('change', (e) => {
        row.enabled = e.target.checked;
        rowEl.classList.toggle('disabled', !row.enabled);
        savePrefs();
      });
      rowEl.querySelector('.sday-bed').addEventListener('change', (e) => {
        row.bedtime = e.target.value;
        savePrefs();
      });
      rowEl.querySelector('.sday-wake').addEventListener('change', (e) => {
        row.waketime = e.target.value;
        savePrefs();
      });
      rowEl.querySelector('.sday-alarm').addEventListener('change', (e) => {
        row.alarmId = Number(e.target.value);
        savePrefs();
      });
    });

    $('btn-copy-mon-weekdays').addEventListener('click', () => {
      const mon = state.weekSchedule[1];
      for (let i = 2; i <= 5; i++) {
        state.weekSchedule[i] = { ...mon };
      }
      savePrefs();
      renderControls();
    });

    $('btn-save-schedule').addEventListener('click', async () => {
      savePrefs();
      const sleepyBytes = [];
      const wakeBytes = [];
      const alarmNibbles = [];
      for (let i = 0; i < 7; i++) {
        const r = state.weekSchedule[i];
        if (!r.enabled) {
          sleepyBytes.push(0xff, 0xff);
          wakeBytes.push(0xff, 0xff);
          alarmNibbles.push(9); // INACTIVE
        } else {
          const [bh, bm] = r.bedtime.split(':').map(Number);
          const [wh, wm] = r.waketime.split(':').map(Number);
          sleepyBytes.push(toBcd(bh), toBcd(bm));
          wakeBytes.push(toBcd(wh), toBcd(wm));
          alarmNibbles.push(r.alarmId);
        }
      }
      alarmNibbles.push(state.alarmSfxId);
      const alarmBytes = reduceLowNibbles(alarmNibbles);
      await ble.sendMagicBulletCommand(72, sleepyBytes, 'SET_SLEEPY_TIMES (7 days)');
      await ble.sendMagicBulletCommand(70, wakeBytes, 'SET_R2R_TIMES (7 days)');
      await ble.sendMagicBulletCommand(74, alarmBytes, `SET_R2R_ALARMS (SFX ${state.alarmSfxId})`);
    });

    $('ctl-nap-dur').addEventListener('change', (e) => {
      state.napDurationId = Number(e.target.value);
      savePrefs();
    });
    $('ctl-nap-alarm').addEventListener('change', (e) => {
      state.napAlarmId = Number(e.target.value);
      savePrefs();
      ble.sendMagicBulletCommand(79, [state.napAlarmId], `SET_NAP_TIME_ALARM (${state.napAlarmId})`);
    });
    $('btn-start-nap').addEventListener('click', async () => {
      await ble.sendMagicBulletCommand(79, [state.napAlarmId], `SET_NAP_TIME_ALARM (${state.napAlarmId})`);
      await ble.sendMagicBulletCommand(77, [state.napDurationId], `START_NAP_TIME (id=${state.napDurationId})`);
    });
    $('btn-stop-nap').addEventListener('click', () => {
      ble.sendMagicBulletCommand(77, [0], 'START_NAP_TIME (INACTIVE / STOP)');
    });
  } else if (state.lumaTab === 'clock') {
    const sendClock = () => {
      savePrefs();
      const packed = reduceLowNibbles([
        0,
        state.clockDisplayOn ? 1 : 0,
        state.clockBrightness,
        state.clock24h ? 1 : 0,
      ]);
      ble.sendMagicBulletCommand(121, packed, `SET_CLOCK_SETTINGS (on=${state.clockDisplayOn}, b=${state.clockBrightness}, 24h=${state.clock24h})`);
      renderStageVisual();
    };

    $('ctl-clock-on').addEventListener('change', (e) => { state.clockDisplayOn = e.target.checked; sendClock(); });
    $('ctl-clock-fmt').addEventListener('change', (e) => { state.clock24h = Number(e.target.value) === 1; sendClock(); renderControls(); });
    $('ctl-clock-bright').addEventListener('input', (e) => {
      state.clockBrightness = Number(e.target.value);
      $('val-clock-bright').textContent = `${state.clockBrightness} / 9`;
    });
    $('ctl-clock-bright').addEventListener('change', sendClock);
    $('btn-save-clock').addEventListener('click', sendClock);

    $('ctl-manual-time').addEventListener('change', (e) => { state.manualTime = e.target.value; });
    $('ctl-manual-day').addEventListener('change', (e) => { state.manualWeekday = Number(e.target.value); });

    $('btn-sync-clock').addEventListener('click', () => {
      const now = new Date();
      const payload = [
        toBcd(now.getHours()),
        toBcd(now.getMinutes()),
        toBcd(now.getSeconds()),
        toBcd(now.getDay() + 1),
      ];
      ble.sendMagicBulletCommand(48, payload, `SET_CURRENT_DATE (${now.toLocaleTimeString()})`);
    });

    $('btn-send-manual-time').addEventListener('click', () => {
      const [h, m] = state.manualTime.split(':').map(Number);
      const payload = [toBcd(h), toBcd(m), toBcd(0), toBcd(state.manualWeekday + 1)];
      ble.sendMagicBulletCommand(48, payload, `SET_CURRENT_DATE (${state.manualTime}, day=${state.manualWeekday + 1})`);
    });

    $('btn-refresh-device').addEventListener('click', async () => {
      await ble.sendMagicBulletCommand(83, [], 'REQUEST_GLOBAL_STATE');
      await ble.sendMagicBulletCommand(122, [], 'REQUEST_CLOCK_SETTINGS');
      await ble.sendMagicBulletCommand(71, [], 'REQUEST_R2R_TIMES');
      await ble.sendMagicBulletCommand(73, [], 'REQUEST_SLEEPY_TIMES');
      await ble.sendMagicBulletCommand(76, [], 'REQUEST_R2R_ALARMS');
    });
  }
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
  loadPrefs();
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

  // Language switcher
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

  // Sync live Lumalou / Bunny hardware responses into UI
  ble.addEventListener('magic-response', (ev) => {
    const data = ev.detail;
    if (!data || data.length < 2) return;
    const rspId = data[0];
    const body = data.slice(1);
    if (rspId === 2) {
      const parsed = parseLumaGlobalState(body);
      if (parsed) {
        state.lightOn = parsed.lightOn;
        state.brightness = Math.min(9, parsed.brightness);
        state.lightColorId = Math.min(9, parsed.lightColorId);
        state.audioOn = parsed.musicOn;
        state.volume = Math.min(9, parsed.volume);
        state.durationId = Math.min(5, parsed.durationId);
        state.r2rEnabled = parsed.r2rOn;
        state.clockDisplayOn = parsed.clockOn;
        state.clockBrightness = Math.min(9, parsed.clockBrightness);
        state.clock24h = parsed.clock24h;
        state.routineMusicOn = parsed.routineMusicOn;
        state.taskRewardSfxOn = parsed.taskRewardSfxOn;
        state.routineRewardSfxOn = parsed.routineRewardSfxOn;
        state.lightDurationId = Math.min(4, parsed.lightDurationId);
        state.routineVolume = Math.min(9, parsed.routineVolume);
        state.routineModeOn = parsed.routineModeOn;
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

  await loadDescriptor(state.device.code);
  ble.log('info', 'Smart Connect Web gestart (16 apparaten & 29 originele audiotracks geladen)');
  initPwaSupport();
  applyLanguage();
}

function initPwaSupport() {
  const offlineEl = $('spec-offline');
  const installBtn = $('btn-install-app');
  const cacheAudioBtn = $('btn-cache-audio');

  const updateOfflineStatus = (swReady = false) => {
    if (!offlineEl) return;
    if (!navigator.onLine) {
      offlineEl.textContent = t('offlineActive');
    } else if (swReady || navigator.serviceWorker?.controller) {
      offlineEl.textContent = t('offlineReady');
    } else {
      offlineEl.textContent = t('offlineInstalling');
    }
  };

  // Register Service Worker for 100% offline app shell + device JSONs + audio
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(() => {
      return navigator.serviceWorker.ready;
    }).then(() => {
      updateOfflineStatus(true);
      ble.log('info', 'PWA Service Worker actief — app werkt ook volledig offline');
    }).catch((err) => {
      ble.log('warn', `Service Worker fout: ${err.message}`);
    });
  }
  window.addEventListener('online', () => updateOfflineStatus(true));
  window.addEventListener('offline', () => updateOfflineStatus(true));
  updateOfflineStatus(Boolean(navigator.serviceWorker?.controller));

  // Web Install API with beforeinstallprompt fallback (per modern-web-guidance `install-web-app`)
  const supportsWebInstall = typeof Navigator.prototype.install === 'function';
  let deferredInstallPrompt;

  if (installBtn) {
    if (supportsWebInstall) {
      installBtn.hidden = false;
    }

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      if (!supportsWebInstall) {
        installBtn.hidden = false;
      }
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = undefined;
      installBtn.hidden = true;
      ble.log('info', 'PWA geïnstalleerd op apparaat');
    });

    installBtn.addEventListener('click', async () => {
      if (installBtn.getAttribute('aria-disabled') === 'true') return;
      installBtn.setAttribute('aria-disabled', 'true');
      try {
        if (supportsWebInstall) {
          await navigator.install();
          installBtn.hidden = true;
        } else if (deferredInstallPrompt) {
          const promptEvent = deferredInstallPrompt;
          deferredInstallPrompt = undefined;
          await promptEvent.prompt();
          const { outcome } = await promptEvent.userChoice;
          ble.log('info', `Installatiekeuze: ${outcome}`);
          if (!deferredInstallPrompt) installBtn.hidden = true;
        }
      } catch (err) {
        if (err?.name !== 'AbortError') {
          ble.log('warn', `Installatiefout: ${err.message}`);
        }
      } finally {
        installBtn.removeAttribute('aria-disabled');
      }
    });
  }

  // Optional 1-click offline caching of all 29 MP3 lullabies (~41 MB)
  if (cacheAudioBtn && 'caches' in window) {
    const checkCachedCount = async () => {
      try {
        const cache = await caches.open('lumalou-audio-v1');
        const keys = await cache.keys();
        if (keys.length >= OFFICIAL_AUDIO_TRACKS.length) {
          cacheAudioBtn.textContent = t('cacheAudioDone');
        }
      } catch {}
    };
    checkCachedCount();

    cacheAudioBtn.addEventListener('click', async () => {
      if (cacheAudioBtn.getAttribute('aria-disabled') === 'true') return;
      cacheAudioBtn.setAttribute('aria-disabled', 'true');
      try {
        const cache = await caches.open('lumalou-audio-v1');
        let done = 0;
        for (const tr of OFFICIAL_AUDIO_TRACKS) {
          const url = `/${tr.file}`;
          const exists = await cache.match(url);
          if (!exists) {
            const res = await fetch(url);
            if (res.ok) await cache.put(url, res);
          }
          done++;
          cacheAudioBtn.textContent = `${t('cacheAudioBusy')} (${done}/${OFFICIAL_AUDIO_TRACKS.length})`;
        }
        cacheAudioBtn.textContent = t('cacheAudioDone');
        ble.log('info', 'Alle 29 slaapliedjes opgeslagen in offline cache');
      } catch (err) {
        ble.log('warn', `Offline audio opslaan mislukt: ${err.message}`);
        cacheAudioBtn.textContent = t('cacheAudio');
      } finally {
        cacheAudioBtn.removeAttribute('aria-disabled');
      }
    });
  }
}

init();
