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
  getWeekdayName,
  LUMA_BUILTIN_SONGS,
} from './devices-catalog.js';
import { I18N, LANGUAGES, matchSupportedLang, pickLang } from './i18n.js';
import { SmartConnectBLE } from './ble-engine.js';
import { SupportBillingManager, DONATION_CONFIG } from './pro-billing.js';
import {
  toBcd,
  reduceLowNibbles,
  encodeDayRoutineBytes,
  parseLumaGlobalState,
} from './mpid-crypto.js';

const STORAGE_KEY = 'lumalink_state_v3';

function detectInitialLang() {
  try {
    const saved = localStorage.getItem('sc_lang');
    if (saved && I18N[saved]) return saved;
  } catch { /* ignore */ }
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language || 'nl'];
  for (const l of langs) {
    const matched = matchSupportedLang(l);
    if (matched) return matched;
  }
  return 'nl';
}

function makeDefaultDaySchedules() {
  return WEEKDAYS.map((d) => ({
    dayIdx: d.idx,
    enabled: true,
    bedtime: '19:30',
    wakeTime: '07:00',
    alarmOffsetId: 0,
  }));
}

function makeDefaultDayRoutines() {
  return WEEKDAYS.map((d) => ({
    dayIdx: d.idx,
    enabled: true,
    startTime: '19:00',
    tasks: [1, 2, 3, 7],
  }));
}

function hexToRgba(hex, alpha) {
  const clean = (hex || '#f4b956').replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 244;
  const g = parseInt(clean.slice(2, 4), 16) || 185;
  const b = parseInt(clean.slice(4, 6), 16) || 86;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function haptic(style = 'LIGHT') {
  try {
    const Haptics = window.Capacitor?.Plugins?.Haptics;
    if (Haptics?.impact) {
      Haptics.impact({ style });
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(style === 'MEDIUM' ? 18 : 10);
    }
  } catch { /* ignore */ }
}

async function initNativeChrome() {
  try {
    const StatusBar = window.Capacitor?.Plugins?.StatusBar;
    if (StatusBar) {
      await StatusBar.setStyle({ style: 'DARK' }).catch(() => {});
      await StatusBar.setBackgroundColor({ color: '#13111c' }).catch(() => {});
    }
  } catch { /* ignore */ }
}

const ble = new SmartConnectBLE();
const support = new SupportBillingManager();

function syncRangeFill(input) {
  if (!input) return;
  const min = Number(input.min || 0);
  const max = Number(input.max || 9);
  const val = Number(input.value || 0);
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  input.style.setProperty('--fill', `${pct}%`);
}

function updateSupportPill() {
  const pill = $('#btn-open-support');
  const lbl = $('#support-pill-label');
  if (!pill || !lbl) return;
  if (support.hasDonated) {
    pill.classList.add('unlocked');
    lbl.textContent = t('supportThankBadge');
  } else {
    pill.classList.remove('unlocked');
    lbl.textContent = t('supportBadge');
  }
}

const TIP_ICONS = {
  coffee: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 7h9v5.2A3.8 3.8 0 0 1 9.2 16H7.8A3.8 3.8 0 0 1 4 12.2V7zm9 1h1.6a2.1 2.1 0 1 1 0 4.2H13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.5 4.2c0-.8.8-1 .8-1.7M9.5 4.2c0-.8.8-1 .8-1.7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  moon: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M13.8 12.9A5.8 5.8 0 0 1 7.1 6.2a5.8 5.8 0 1 0 6.7 6.7z" fill="currentColor"/></svg>',
  star: '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 2.6l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.8l5-.7L10 2.6z" fill="currentColor"/></svg>',
};

const TIER_LABEL_KEY = {
  small: 'supportTierSmall',
  medium: 'supportTierMedium',
  large: 'supportTierLarge',
};

function renderSupportDialog() {
  const body = $('#support-dialog-body');
  if (!body) return;
  const status = support.getStatus();

  if (status.hasDonated) {
    body.innerHTML = `
      <div class="dialog-header" style="justify-content:flex-end; margin-bottom:0;">
        <form method="dialog">
          <button type="submit" class="btn-icon" value="close" aria-label="Close">✕</button>
        </form>
      </div>
      <div class="pro-hero">
        <div class="pro-crest heart">
          <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 20.4S3.5 14.9 3.5 8.8A4.8 4.8 0 0 1 12 5.8a4.8 4.8 0 0 1 8.5 3c0 6.1-8.5 11.6-8.5 11.6z" fill="currentColor"/></svg>
        </div>
        <h1 id="support-dialog-title">${escapeHtml(t('supportDoneTitle'))}</h1>
        <p>${escapeHtml(t('supportDoneDesc'))}</p>
      </div>
      <div class="pro-cta-stack">
        <form method="dialog">
          <button type="submit" class="btn-primary pro-cta-btn" value="close">OK</button>
        </form>
        ${!status.isLivePayment ? `<button type="button" class="pro-restore-btn" id="btn-reset-support-preview">${escapeHtml(t('supportResetPreview'))}</button>` : ''}
      </div>
    `;
    $('#btn-reset-support-preview', body)?.addEventListener('click', () => {
      haptic('LIGHT');
      support.resetPreview();
      renderSupportDialog();
    });
    return;
  }

  body.innerHTML = `
    <div class="dialog-header" style="justify-content:flex-end; margin-bottom:0;">
      <form method="dialog">
        <button type="submit" class="btn-icon" value="close" aria-label="Close">✕</button>
      </form>
    </div>
    <div class="pro-hero">
      <div class="pro-crest heart">
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 20.4S3.5 14.9 3.5 8.8A4.8 4.8 0 0 1 12 5.8a4.8 4.8 0 0 1 8.5 3c0 6.1-8.5 11.6-8.5 11.6z" fill="currentColor"/></svg>
      </div>
      <h1 id="support-dialog-title">${escapeHtml(t('supportTitle'))}</h1>
      <span class="pro-nosub-pill">${escapeHtml(t('supportFreeNote'))}</span>
      <p>${escapeHtml(t('supportSubtitle'))}</p>
    </div>

    <div class="tip-tiers">
      ${DONATION_CONFIG.tiers.map((tier) => `
        <button type="button" class="tip-card ${tier.popular ? 'popular' : ''}" data-tip-tier="${tier.id}">
          ${tier.popular ? `<span class="tip-popular-tag">${escapeHtml(t('supportPopular'))}</span>` : ''}
          <span class="tip-icon">${TIP_ICONS[tier.icon] || ''}</span>
          <span class="tip-name">${escapeHtml(t(TIER_LABEL_KEY[tier.id]))}</span>
          <span class="tip-price">${escapeHtml(status.pricesByTier[tier.id] || tier.fallbackPrice)}</span>
        </button>
      `).join('')}
    </div>

    <div class="pro-cta-stack">
      <button type="button" class="btn-ghost" id="btn-support-later" style="width:100%; min-height:42px;">${escapeHtml(t('supportLaterBtn'))}</button>
      ${status.isNative ? `<button type="button" class="pro-restore-btn" id="btn-support-restore">${escapeHtml(t('supportRestoreBtn'))}</button>` : ''}
    </div>
    ${!status.isLivePayment ? `<p class="pro-footnote">${escapeHtml(t('supportSandboxNote'))}</p>` : ''}
  `;

  $$('[data-tip-tier]', body).forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (btn.disabled) return;
      btn.disabled = true;
      haptic('MEDIUM');
      try {
        const result = await support.donate(btn.dataset.tipTier);
        if (result?.status === 'redirecting') {
          return;
        }
        renderSupportDialog();
        showToast(t('supportDoneToast'));
      } catch (err) {
        if (err?.userCancelled) return;
        showToast(err?.message || 'Error');
      } finally {
        btn.disabled = false;
      }
    });
  });

  $('#btn-support-later', body)?.addEventListener('click', () => {
    haptic('LIGHT');
    support.markDismissed();
    closeTopLayer($('#support-dialog'));
  });

  $('#btn-support-restore', body)?.addEventListener('click', async () => {
    haptic('LIGHT');
    const restored = await support.restoreSupport();
    renderSupportDialog();
    showToast(restored ? t('supportRestoredToast') : t('supportNothingToRestore'));
  });
}

function openSupportDialog() {
  renderSupportDialog();
  const dlg = $('#support-dialog');
  if (dlg && !dlg.open) dlg.showModal();
}

function maybePromptSupport() {
  if (support.recordInteraction()) {
    setTimeout(() => {
      const anyOpen = $$('dialog[open]').length > 0;
      if (!anyOpen && !support.hasDonated) {
        openSupportDialog();
      }
    }, 650);
  }
}

const state = {
  lang: detectInitialLang(),
  device: DEVICE_CATALOG[0],
  connected: false,
  nativeBle: false,
  bleName: '',
  firmwareVersion: '',
  batteryMv: null,
  activeSubtab: 'soother',
  mobileTab: 'home',
  selectedRoutineDay: new Date().getDay(),
  power: true,
  lightOn: true,
  lightColorId: 7,
  brightness: 6,
  lightDurationId: 2,
  audioOn: false,
  audioModeId: 0,
  volume: 5,
  durationId: 1,
  playlist: [1, 2, 3, 8, 9, 13],
  routineModeOn: true,
  dayRoutines: makeDefaultDayRoutines(),
  routineProgress: 2,
  routineMusicOn: true,
  taskRewardSfx: true,
  routineRewardSfx: true,
  routineVolume: 6,
  r2rEnabled: true,
  alarmSfxId: 0,
  schedules: makeDefaultDaySchedules(),
  napDurationId: 4,
  napAlarmId: 0,
  napActive: false,
  napEndsAt: 0,
  clockDisplayOn: true,
  clock24h: true,
  clockBrightness: 5,
  prescaler: 0,
  whisper: {
    cryEnabled: true,
    checkLight: false,
    floorLight: false,
    panelLight: true,
    vibeLevel: 0,
    lightColorId: 7,
    audioModeId: 0,
    volume: 5,
  },
  classic: {
    speed: 0,
    mobile: false,
    vibe: false,
    projector: false,
    nightlight: false,
    mic: false,
    audioModeId: 0,
    volume: 4,
  },
};

function persistState() {
  try {
    const snapshot = {
      deviceCode: state.device.code,
      lightColorId: state.lightColorId,
      brightness: state.brightness,
      lightDurationId: state.lightDurationId,
      audioModeId: state.audioModeId,
      volume: state.volume,
      durationId: state.durationId,
      playlist: state.playlist,
      routineModeOn: state.routineModeOn,
      dayRoutines: state.dayRoutines,
      routineMusicOn: state.routineMusicOn,
      taskRewardSfx: state.taskRewardSfx,
      routineRewardSfx: state.routineRewardSfx,
      routineVolume: state.routineVolume,
      r2rEnabled: state.r2rEnabled,
      alarmSfxId: state.alarmSfxId,
      schedules: state.schedules,
      napDurationId: state.napDurationId,
      napAlarmId: state.napAlarmId,
      napEndsAt: state.napActive ? state.napEndsAt : 0,
      clockDisplayOn: state.clockDisplayOn,
      clock24h: state.clock24h,
      clockBrightness: state.clockBrightness,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch { /* ignore */ }
}

function hydrateState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.deviceCode) {
      const found = DEVICE_CATALOG.find((d) => d.code === saved.deviceCode);
      if (found) {
        state.device = found;
        ble.activeCatalogDevice = found;
      }
    }
    const keys = [
      'lightColorId', 'brightness', 'lightDurationId', 'audioModeId', 'volume', 'durationId',
      'routineModeOn', 'routineMusicOn', 'taskRewardSfx', 'routineRewardSfx', 'routineVolume',
      'r2rEnabled', 'alarmSfxId', 'napDurationId', 'napAlarmId',
      'clockDisplayOn', 'clock24h', 'clockBrightness',
    ];
    for (const k of keys) {
      if (saved[k] !== undefined) state[k] = saved[k];
    }
    if (saved.napEndsAt && saved.napEndsAt > Date.now()) {
      state.napActive = true;
      state.napEndsAt = saved.napEndsAt;
    }
    if (Array.isArray(saved.playlist)) state.playlist = saved.playlist.slice(0, 12);
    if (Array.isArray(saved.dayRoutines) && saved.dayRoutines.length === 7) state.dayRoutines = saved.dayRoutines;
    if (Array.isArray(saved.schedules) && saved.schedules.length === 7) state.schedules = saved.schedules;
  } catch { /* ignore */ }
}

const t = (key) => I18N[state.lang]?.[key] || I18N.en[key] || key;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

let toastTimer = null;
function showToast(message) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getActiveColorObj() {
  const id = state.device.panelType === 'whisper' ? state.whisper.lightColorId : state.lightColorId;
  return LUMA_LIGHT_COLORS.find((c) => c.id === id) || LUMA_LIGHT_COLORS[7];
}

function isLightCurrentlyOn() {
  if (!state.power) return false;
  const pt = state.device.panelType;
  if (pt === 'lumalou' || pt === 'bunny') return state.lightOn;
  if (pt === 'whisper') return state.whisper.checkLight || state.whisper.floorLight || state.whisper.panelLight;
  return state.classic.nightlight || state.classic.projector;
}

function updateAmbientGlow() {
  const color = getActiveColorObj();
  const alpha = isLightCurrentlyOn() ? 0.16 : 0.05;
  document.documentElement.style.setProperty('--ambient-glow', hexToRgba(color.hex, alpha));
}

const NAP_MINUTES_BY_ID = { 1: 15, 2: 30, 3: 45, 4: 60, 5: 90, 6: 120, 7: 150, 8: 180 };

function formatNapRemaining() {
  if (!state.napActive) return '';
  if (!state.napEndsAt) return t('playing');
  const remSec = Math.max(0, Math.ceil((state.napEndsAt - Date.now()) / 1000));
  if (remSec <= 0) return '';
  const mins = Math.floor(remSec / 60);
  const secs = remSec % 60;
  return `⏳ ${mins}:${String(secs).padStart(2, '0')}`;
}

function getActiveQuickScene() {
  if (!state.lightOn && !state.audioOn) return 'alloff';
  if (state.lightOn && state.lightColorId === 7 && state.brightness === 4 && state.audioOn && state.audioModeId === 2) return 'bedtime';
  if (state.lightOn && state.lightColorId === 2 && state.brightness === 7 && !state.audioOn) return 'story';
  if (state.lightOn && state.lightColorId === 1 && state.brightness === 2) return 'nightglow';
  return '';
}

let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
}

async function closeTopLayer(dialog) {
  if (!dialog || !dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 400)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

function formatLiveClock() {
  const now = new Date();
  let h = now.getHours();
  const m = String(now.getMinutes()).padStart(2, '0');
  if (state.clock24h) {
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${suffix}`;
}

function applyTranslations() {
  document.documentElement.lang = state.lang;
  document.title = t('appTitle');
  const langObj = LANGUAGES.find((l) => l.code === state.lang) || LANGUAGES[0];
  const shortEl = $('#active-lang-short');
  if (shortEl) shortEl.textContent = langObj.short;

  $$('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });
  updateTopbarStatus();
  updateSupportPill();
  renderDeviceStage();
  renderDevicePicker();
  renderLangPicker();
  renderControls();
  renderBottomNav();
  renderBleLogs();
  updateOfflineBadge();
}

function updateTopbarStatus() {
  const devName = pickLang(state.device.name, state.lang);
  const heading = $('#device-heading');
  if (heading) heading.textContent = devName;
  const summary = $('#device-summary');
  if (summary) summary.textContent = pickLang(state.device.summary, state.lang);
  const codeEl = $('#spec-code');
  if (codeEl) codeEl.textContent = state.device.code.toUpperCase();
  const protoEl = $('#spec-protocol');
  if (protoEl) {
    protoEl.textContent =
      state.device.protocol === 'magic-bullet'
        ? 'MagicBullet · MPID P-256'
        : state.device.protocol === 'magic-wand'
          ? 'MagicWand · MPID P-256'
          : 'Classic GATT';
  }

  const btn = $('#btn-ble-connect');
  const btnText = $('#ble-btn-text');
  const connEl = $('#spec-connection');
  if (state.connected) {
    btn?.classList.add('connected');
    if (btnText) btnText.textContent = 'BLE ✓';
    const lbl = state.nativeBle ? t('nativeBleStatus') : t('bleStatus');
    if (connEl) connEl.textContent = `${lbl} (${state.bleName})`;
  } else {
    btn?.classList.remove('connected');
    if (btnText) btnText.textContent = t('bleConnectBtn');
    if (connEl) connEl.textContent = t('demoStatus');
  }

  const fwRow = $('#spec-fw-row');
  const fwEl = $('#spec-fw');
  if (fwRow && fwEl) {
    if (state.firmwareVersion || state.batteryMv !== null) {
      const parts = [];
      if (state.firmwareVersion) parts.push(`v${state.firmwareVersion}`);
      if (state.batteryMv !== null) parts.push(`${(state.batteryMv / 1000).toFixed(2)} V`);
      fwEl.textContent = parts.join(' · ');
      fwRow.hidden = false;
    } else {
      fwRow.hidden = true;
    }
  }
}

const ON_SHORT = {
  nl: 'Aan', en: 'On', de: 'An', fr: 'Actif', es: 'On', it: 'On', pt: 'On', pl: 'Wł.',
  tr: 'Açık', sv: 'På', da: 'Til', nb: 'På', fi: 'Päällä', cs: 'Zap.', el: 'On', ru: 'Вкл',
  zh: '开', 'zh-TW': '開', ja: 'オン', ko: '켜짐',
};

function renderQuickStrip() {
  const strip = $('#quick-strip');
  if (!strip) return;
  const isMagic = state.device.panelType === 'lumalou' || state.device.panelType === 'bunny';
  strip.innerHTML = `
    <button type="button" class="quick-pill" id="toggle-master-power" aria-pressed="${state.power ? 'true' : 'false'}">
      <span class="quick-pill-dot"></span>
      <span>${escapeHtml(state.power ? (ON_SHORT[state.lang] || 'On') : t('off'))}</span>
    </button>
    ${isMagic ? `
      <button type="button" class="quick-pill" id="toggle-quick-light" aria-pressed="${state.lightOn ? 'true' : 'false'}">
        <span class="quick-pill-dot"></span>
        <span>${escapeHtml(t('tabLight'))}</span>
      </button>
      <button type="button" class="quick-pill" id="toggle-quick-audio" aria-pressed="${state.audioOn ? 'true' : 'false'}">
        <span class="quick-pill-dot"></span>
        <span>${escapeHtml(t('quickAudio'))}</span>
      </button>
    ` : ''}
  `;

  $('#toggle-master-power')?.addEventListener('click', async () => {
    haptic('LIGHT');
    state.power = !state.power;
    if (isMagic) {
      await ble.sendMagicBulletCommand(3, [state.power ? 1 : 0], 'SET_GLOBAL_ON');
    } else if (state.device.panelType === 'whisper') {
      await ble.sendMagicWandCommand(0x0001, [state.power ? 1 : 0], 'WHISPER_POWER');
    } else {
      await ble.sendClassicAttribute(1, state.power ? 1 : 0, 'POWER');
    }
    renderDeviceStage();
  });

  $('#toggle-quick-light')?.addEventListener('click', async () => {
    haptic('LIGHT');
    state.lightOn = !state.lightOn;
    if (state.lightOn) {
      state.power = true;
      await ble.sendMagicBulletCommand(60, [state.lightColorId], 'SET_LIGHT_COLOR');
      await ble.sendMagicBulletCommand(58, [state.brightness], 'SET_LED_BRIGHTNESS');
    } else {
      await ble.sendMagicBulletCommand(62, [], 'TURN_OFF_CLOUD_BACKLIGHT');
    }
    renderDeviceStage();
    const panelSwitch = $('#sw-light-on');
    if (panelSwitch) panelSwitch.checked = state.lightOn;
  });

  $('#toggle-quick-audio')?.addEventListener('click', async () => {
    haptic('LIGHT');
    state.audioOn = !state.audioOn;
    if (state.audioOn) {
      state.power = true;
      await ble.sendMagicBulletCommand(63, [state.audioModeId], 'PLAY_AUDIO');
      await ble.sendMagicBulletCommand(55, [state.volume], 'SET_VOLUME');
    } else {
      await ble.sendMagicBulletCommand(56, [], 'TURN_OFF_AUDIO');
    }
    renderDeviceStage();
    const panelSwitch = $('#sw-audio-on');
    if (panelSwitch) panelSwitch.checked = state.audioOn;
  });
}

function buildStageStatusLine() {
  const colorObj = getActiveColorObj();
  const activeLight = isLightCurrentlyOn();
  const pt = state.device.panelType;
  if (pt === 'lumalou') {
    const currentDay = state.dayRoutines[state.selectedRoutineDay];
    const totalTasks = currentDay?.tasks.length || 0;
    const stars = '★'.repeat(Math.min(state.routineProgress, totalTasks)) +
      '☆'.repeat(Math.max(0, totalTasks - state.routineProgress));
    const parts = [];
    if (activeLight) parts.push(`${pickLang(colorObj, state.lang)} · ${state.brightness}/9`);
    if (state.audioOn) parts.push(`${t('playing')} (${state.volume}/9)`);
    if (state.napActive) parts.push(formatNapRemaining() || t('napSection'));
    if (totalTasks > 0) parts.push(stars);
    return parts.join(' · ') || t('off');
  }
  if (pt === 'bunny') return activeLight ? `${pickLang(colorObj, state.lang)} · ${state.brightness}/9` : t('off');
  if (pt === 'whisper') return state.whisper.cryEnabled ? t('crySensor') : t('off');
  const bits = [];
  if (state.device.features?.swing && state.classic.speed > 0) bits.push(`${t('swingSpeed')} ${state.classic.speed}/6`);
  if (state.classic.projector) bits.push(t('projector'));
  if (state.classic.vibe) bits.push(t('vibration'));
  return bits.join(' · ') || t('off');
}

function updateStageLiveStatusText() {
  const liveStatus = $('#stage-live-status');
  if (liveStatus) liveStatus.textContent = buildStageStatusLine();
}

function renderDeviceStage() {
  const stage = $('#stage-visual');
  if (!stage) return;
  const colorObj = getActiveColorObj();
  const activeLight = isLightCurrentlyOn();
  const glowOpacity = activeLight ? 0.25 + (state.brightness / 9) * 0.55 : 0.04;
  const pt = state.device.panelType;

  updateAmbientGlow();

  let svg = '';
  let statusLine = '';

  if (pt === 'lumalou') {
    const currentDay = state.dayRoutines[state.selectedRoutineDay];
    const totalTasks = currentDay?.tasks.length || 0;
    const stars = '★'.repeat(Math.min(state.routineProgress, totalTasks)) +
      '☆'.repeat(Math.max(0, totalTasks - state.routineProgress));
    const clockText = state.power && state.clockDisplayOn ? formatLiveClock() : '';

    svg = `
      <svg class="stage-svg" viewBox="0 0 180 150" aria-hidden="true">
        <defs>
          <radialGradient id="cloudFill" cx="50%" cy="38%" r="65%">
            <stop offset="0%" stop-color="${activeLight ? colorObj.hex : '#3a3454'}" stop-opacity="${activeLight ? 0.52 : 0.85}"/>
            <stop offset="100%" stop-color="${activeLight ? colorObj.hex : '#26213a'}" stop-opacity="${activeLight ? 0.22 : 0.92}"/>
          </radialGradient>
        </defs>
        ${activeLight ? `
          <circle cx="34" cy="34" r="2.2" fill="#fce0b6" opacity="0.8"/>
          <circle cx="148" cy="28" r="1.8" fill="#fce0b6" opacity="0.65"/>
          <path d="M144 46l1.5 3.2 3.2 1.5-3.2 1.5-1.5 3.2-1.5-3.2-3.2-1.5 3.2-1.5z" fill="#fce0b6" opacity="0.85"/>
        ` : ''}
        <path d="M90 26c-22.5 0-41 14.5-45.2 35-13 3.2-22.8 14.8-22.8 28.8 0 16.5 13.3 29.8 29.8 29.8h76.4c16.2 0 29.4-13 29.4-29.2 0-14.8-10.8-26.8-25-28.8C128.4 40.8 111 26 90 26z"
          fill="url(#cloudFill)"
          stroke="${activeLight ? colorObj.hex : '#8b80a8'}" stroke-width="2.8" stroke-linejoin="round"/>
        <ellipse cx="62" cy="83" rx="6.5" ry="3.8" fill="#f39ca9" opacity="${activeLight ? 0.48 : 0.25}"/>
        <ellipse cx="118" cy="83" rx="6.5" ry="3.8" fill="#f39ca9" opacity="${activeLight ? 0.48 : 0.25}"/>
        ${activeLight ? `
          <circle cx="71" cy="75" r="3.6" fill="#faf5ee"/>
          <circle cx="109" cy="75" r="3.6" fill="#faf5ee"/>
          <path d="M81 84.5c2.8 3.2 5.8 4.4 9 4.4s6.2-1.2 9-4.4" fill="none" stroke="#faf5ee" stroke-width="2.6" stroke-linecap="round"/>
        ` : `
          <path d="M66 76c2.5 2.8 7.5 2.8 10 0M104 76c2.5 2.8 7.5 2.8 10 0" fill="none" stroke="#c8bfd9" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M84 85.5c2 1.8 4 2.5 6 2.5s4-.7 6-2.5" fill="none" stroke="#c8bfd9" stroke-width="2.2" stroke-linecap="round"/>
        `}
        ${clockText ? `<text x="90" y="109" text-anchor="middle" fill="#faf5ee" font-size="13.5" font-weight="700" font-family="Nunito, Plus Jakarta Sans, sans-serif">${escapeHtml(clockText)}</text>` : ''}
      </svg>`;
    const parts = [];
    if (activeLight) parts.push(`${pickLang(colorObj, state.lang)} · ${state.brightness}/9`);
    if (state.audioOn) parts.push(`${t('playing')} (${state.volume}/9)`);
    if (state.napActive) parts.push(formatNapRemaining() || t('napSection'));
    if (totalTasks > 0) parts.push(stars);
    statusLine = parts.join(' · ') || t('off');
  } else if (pt === 'bunny') {
    svg = `
      <svg class="stage-svg" viewBox="0 0 180 150" aria-hidden="true">
        <ellipse cx="70" cy="40" rx="13" ry="30" fill="${activeLight ? colorObj.hex : '#243456'}" fill-opacity="0.3" stroke="${activeLight ? colorObj.hex : '#7890ba'}" stroke-width="2.8"/>
        <ellipse cx="110" cy="40" rx="13" ry="30" fill="${activeLight ? colorObj.hex : '#243456'}" fill-opacity="0.3" stroke="${activeLight ? colorObj.hex : '#7890ba'}" stroke-width="2.8"/>
        <circle cx="90" cy="96" r="40" fill="${activeLight ? colorObj.hex : '#1f2e4f'}" fill-opacity="${activeLight ? 0.28 : 0.75}" stroke="${activeLight ? colorObj.hex : '#7890ba'}" stroke-width="3"/>
        <circle cx="76" cy="90" r="3.5" fill="#f4f0e8"/>
        <circle cx="104" cy="90" r="3.5" fill="#f4f0e8"/>
        <path d="M84 102c2.5 2.5 4 3 6 3s3.5-.5 6-3" fill="none" stroke="#f4f0e8" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`;
    statusLine = activeLight ? `${pickLang(colorObj, state.lang)} · ${state.brightness}/9` : t('off');
  } else if (pt === 'whisper') {
    svg = `
      <svg class="stage-svg" viewBox="0 0 180 150" aria-hidden="true">
        <rect x="42" y="28" width="96" height="96" rx="28" fill="${activeLight ? colorObj.hex : '#1f2e4f'}" fill-opacity="${activeLight ? 0.25 : 0.7}" stroke="${activeLight ? colorObj.hex : '#7890ba'}" stroke-width="3"/>
        <circle cx="90" cy="76" r="24" fill="none" stroke="#f4f0e8" stroke-opacity="0.7" stroke-width="2.2"/>
        <circle cx="90" cy="76" r="8" fill="${activeLight ? colorObj.hex : '#a4b5d1'}"/>
      </svg>`;
    statusLine = state.whisper.cryEnabled ? t('crySensor') : t('off');
  } else {
    svg = `
      <svg class="stage-svg" viewBox="0 0 180 150" aria-hidden="true">
        <circle cx="90" cy="75" r="46" fill="${activeLight ? colorObj.hex : '#1f2e4f'}" fill-opacity="0.28" stroke="${activeLight ? colorObj.hex : '#7890ba'}" stroke-width="3"/>
        <path d="M68 75c8-16 36-16 44 0-8 16-36 16-44 0z" fill="none" stroke="#f4f0e8" stroke-width="2.4"/>
        <circle cx="90" cy="75" r="6" fill="#f4b956"/>
      </svg>`;
    const bits = [];
    if (state.device.features?.swing && state.classic.speed > 0) bits.push(`${t('swingSpeed')} ${state.classic.speed}/6`);
    if (state.classic.projector) bits.push(t('projector'));
    if (state.classic.vibe) bits.push(t('vibration'));
    statusLine = bits.join(' · ') || t('off');
  }

  stage.classList.toggle('is-glowing', activeLight);
  stage.innerHTML = `
    <button type="button" class="stage-visual-btn" id="btn-stage-toggle" aria-label="${escapeHtml(t('quickLight'))}" aria-pressed="${activeLight ? 'true' : 'false'}">
      <div class="stage-glow" style="background:${colorObj.hex}; opacity:${glowOpacity.toFixed(2)};"></div>
      ${svg}
    </button>
  `;
  $('#btn-stage-toggle', stage)?.addEventListener('click', async () => {
    haptic('LIGHT');
    if (pt === 'lumalou' || pt === 'bunny') {
      state.lightOn = !state.lightOn;
      if (state.lightOn) {
        state.power = true;
        await ble.sendMagicBulletCommand(60, [state.lightColorId], 'SET_LIGHT_COLOR');
        await ble.sendMagicBulletCommand(58, [state.brightness], 'SET_LED_BRIGHTNESS');
      } else {
        await ble.sendMagicBulletCommand(62, [], 'TURN_OFF_CLOUD_BACKLIGHT');
      }
      const panelSwitch = $('#sw-light-on');
      if (panelSwitch) panelSwitch.checked = state.lightOn;
    } else if (pt === 'whisper') {
      state.whisper.panelLight = !state.whisper.panelLight;
      await ble.sendMagicWandCommand(0x0013, [state.whisper.panelLight ? 1 : 0], 'WHISPER_PANEL_LIGHT');
    } else {
      state.classic.nightlight = !state.classic.nightlight;
      await ble.sendClassicAttribute(14, state.classic.nightlight ? 1 : 0, 'NIGHTLIGHT');
    }
    renderDeviceStage();
  });
  const liveStatus = $('#stage-live-status');
  if (liveStatus) liveStatus.textContent = statusLine;

  renderQuickStrip();
}

function renderDevicePicker() {
  const grid = $('#device-grid');
  if (!grid) return;
  grid.innerHTML = DEVICE_CATALOG.map((d) => `
    <button type="button" class="device-option" data-code="${d.code}" aria-current="${d.code === state.device.code ? 'true' : 'false'}">
      <span class="device-option-title">${escapeHtml(pickLang(d.name, state.lang))}</span>
      <span class="device-option-sub">${d.code.toUpperCase()} · ${escapeHtml(pickLang(d.summary, state.lang))}</span>
    </button>
  `).join('');

  $$('.device-option', grid).forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('LIGHT');
      ble.selectDemoDevice(btn.dataset.code);
      closeTopLayer($('#device-picker-dialog'));
    });
  });
}

function renderLangPicker() {
  const grid = $('#lang-grid');
  if (!grid) return;
  grid.innerHTML = LANGUAGES.map((l) => `
    <button type="button" class="lang-option" data-lang="${l.code}" aria-current="${l.code === state.lang ? 'true' : 'false'}">
      <span class="lang-option-name">${escapeHtml(l.label)}</span>
      <span class="lang-option-region">${escapeHtml(l.region)}</span>
    </button>
  `).join('');

  $$('.lang-option', grid).forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('LIGHT');
      const next = btn.dataset.lang;
      if (I18N[next]) {
        state.lang = next;
        try { localStorage.setItem('sc_lang', next); } catch { /* ignore */ }
        applyTranslations();
        closeTopLayer($('#lang-dialog'));
      }
    });
  });
}

const TAB_ICONS = {
  home: '<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><path d="M10 3.2c-3 0-5.4 2-6 4.7-1.7.4-3 1.9-3 3.7 0 2.1 1.7 3.9 3.9 3.9h10.2c2.1 0 3.9-1.7 3.9-3.9 0-2-1.4-3.6-3.3-3.8-.5-2.6-2.9-4.6-5.7-4.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  soother: '<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><path d="M10 3a5.5 5.5 0 0 0-3 10.1V15a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-1.9A5.5 5.5 0 0 0 10 3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.5 18h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  routines: '<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><path d="M10 2.5l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.7l5-.7L10 2.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  schedule: '<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><circle cx="10" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 7.5V11l2.5 1.5M4.5 4L2.5 6M15.5 4l2 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  clock: '<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><path d="M4 6h12M4 10h12M4 14h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="7" cy="6" r="1.8" fill="currentColor"/><circle cx="13" cy="10" r="1.8" fill="currentColor"/><circle cx="9" cy="14" r="1.8" fill="currentColor"/></svg>',
  controls: '<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><path d="M4 6h12M4 10h12M4 14h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="7" cy="6" r="1.8" fill="currentColor"/><circle cx="13" cy="10" r="1.8" fill="currentColor"/><circle cx="9" cy="14" r="1.8" fill="currentColor"/></svg>',
};

function getMobileNavItems() {
  const pt = state.device.panelType;
  if (pt === 'lumalou') {
    return [
      { id: 'soother', label: t('tabLight') },
      { id: 'routines', label: t('subRoutines') },
      { id: 'schedule', label: t('subSchedule') },
      { id: 'clock', label: t('tabClock') },
    ];
  }
  if (pt === 'bunny') {
    return [
      { id: 'soother', label: t('tabLight') },
      { id: 'schedule', label: t('subSchedule') },
    ];
  }
  return [];
}

function renderBottomNav() {
  const nav = $('#bottom-nav');
  if (!nav) return;
  const items = getMobileNavItems();
  if (!items.length) {
    nav.hidden = true;
    nav.innerHTML = '';
    return;
  }
  nav.hidden = false;
  if (!items.some((it) => it.id === state.activeSubtab)) {
    state.activeSubtab = items[0].id;
  }

  nav.innerHTML = items.map((it) => `
    <button type="button" class="bottom-nav-btn" data-mtab="${it.id}" aria-current="${it.id === state.activeSubtab ? 'page' : 'false'}">
      <span class="nav-icon-pill">${TAB_ICONS[it.id] || ''}</span>
      <span>${escapeHtml(it.label)}</span>
    </button>
  `).join('');

  $$('.bottom-nav-btn', nav).forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('LIGHT');
      state.activeSubtab = btn.dataset.mtab;
      renderControls();
      renderBottomNav();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  });
}

function renderControls() {
  const root = $('#controls-root');
  if (!root) return;
  const pt = state.device.panelType;
  if (pt === 'lumalou' || pt === 'bunny') {
    renderMagicBulletControls(root, pt === 'lumalou');
  } else if (pt === 'whisper') {
    renderWhisperControls(root);
  } else {
    renderClassicControls(root);
  }
  $$('.range-input', root).forEach((el) => {
    syncRangeFill(el);
    el.addEventListener('input', () => syncRangeFill(el));
  });
}

function renderMagicBulletControls(root, isLumalou) {
  const tabs = isLumalou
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

  if (!tabs.some((tb) => tb.id === state.activeSubtab)) {
    state.activeSubtab = 'soother';
  }

  const tabBar = `
    <div class="subtab-bar" role="tablist">
      ${tabs.map((tb) => `
        <button type="button" class="subtab-btn" role="tab" data-subtab="${tb.id}" aria-selected="${tb.id === state.activeSubtab ? 'true' : 'false'}">
          ${TAB_ICONS[tb.id] || ''}
          <span>${escapeHtml(tb.label)}</span>
        </button>
      `).join('')}
    </div>
  `;

  let bodyHtml = '';
  if (state.activeSubtab === 'soother') bodyHtml = buildSootherHtml(isLumalou);
  else if (state.activeSubtab === 'routines') bodyHtml = buildRoutinesHtml();
  else if (state.activeSubtab === 'schedule') bodyHtml = buildScheduleHtml();
  else if (state.activeSubtab === 'clock') bodyHtml = buildClockHtml();

  root.innerHTML = tabBar + bodyHtml;

  $$('.subtab-btn', root).forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('LIGHT');
      state.activeSubtab = btn.dataset.subtab;
      state.mobileTab = btn.dataset.subtab;
      renderControls();
      renderBottomNav();
    });
  });

  if (state.activeSubtab === 'soother') wireSootherEvents(root);
  else if (state.activeSubtab === 'routines') wireRoutineEvents(root);
  else if (state.activeSubtab === 'schedule') wireScheduleEvents(root);
  else if (state.activeSubtab === 'clock') wireClockEvents(root);
}

function buildSootherHtml(isLumalou) {
  const colors = isLumalou ? LUMA_LIGHT_COLORS : LUMA_LIGHT_COLORS.filter((c) => [0, 2, 4, 7].includes(c.id));
  const brPct = Math.round((state.brightness / 9) * 100);
  const volPct = Math.round((state.volume / 9) * 100);
  const activeScene = getActiveQuickScene();
  return `
    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 2.5l1.6 4.2 4.2 1.6-4.2 1.6L10 14.1l-1.6-4.2-4.2-1.6 4.2-1.6L10 2.5z" fill="currentColor"/></svg>
          </span>
          <h2>${escapeHtml(t('quickScenes'))}</h2>
        </div>
      </div>
      <div class="scene-grid">
        <button type="button" class="scene-btn" data-scene="bedtime" aria-pressed="${activeScene === 'bedtime' ? 'true' : 'false'}">
          <span class="scene-badge bedtime">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M13.8 12.9A5.8 5.8 0 0 1 7.1 6.2a5.8 5.8 0 1 0 6.7 6.7z" fill="currentColor"/></svg>
          </span>
          <span>${escapeHtml(t('sceneBedtime'))}</span>
        </button>
        <button type="button" class="scene-btn" data-scene="story" aria-pressed="${activeScene === 'story' ? 'true' : 'false'}">
          <span class="scene-badge story">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3.5 5.2A2.2 2.2 0 0 1 5.7 3H10v13H5.7a2.2 2.2 0 0 0-2.2 2V5.2zm13 0A2.2 2.2 0 0 0 14.3 3H10v13h4.3a2.2 2.2 0 0 1 2.2 2V5.2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
          </span>
          <span>${escapeHtml(t('sceneStory'))}</span>
        </button>
        <button type="button" class="scene-btn" data-scene="nightglow" aria-pressed="${activeScene === 'nightglow' ? 'true' : 'false'}">
          <span class="scene-badge nightglow">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="4.5" fill="currentColor"/><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.55"/></svg>
          </span>
          <span>${escapeHtml(t('sceneNightGlow'))}</span>
        </button>
        <button type="button" class="scene-btn" data-scene="alloff" aria-pressed="${activeScene === 'alloff' ? 'true' : 'false'}">
          <span class="scene-badge alloff">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 3v5.5M6.3 5.5a6.2 6.2 0 1 0 7.4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </span>
          <span>${escapeHtml(t('sceneAllOff'))}</span>
        </button>
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 3a5.5 5.5 0 0 0-3 10.1V15a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-1.9A5.5 5.5 0 0 0 10 3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>
          </span>
          <h2>${escapeHtml(t('lightSection'))}</h2>
        </div>
        <span class="section-value" id="lbl-brightness">${state.brightness}/9</span>
      </div>
      <div style="margin-bottom:0.95rem;">
        <label class="switch-row">
          <span>${escapeHtml(t('lightOn'))}</span>
          <input type="checkbox" switch id="sw-light-on" ${state.lightOn ? 'checked' : ''}>
        </label>
      </div>
      <div class="field" style="margin-bottom:1rem;">
        <label class="field-label" for="rng-brightness">
          <span>${escapeHtml(t('brightness'))}</span>
          <strong id="val-brightness">${state.brightness}/9</strong>
        </label>
        <input type="range" id="rng-brightness" class="range-input" min="0" max="9" value="${state.brightness}" style="--fill:${brPct}%;">
      </div>
      <div class="field" style="margin-bottom:1rem;">
        <span class="field-label"><span>${escapeHtml(t('lightDuration'))}</span></span>
        <div class="duration-pills">
          ${LIGHT_DURATION_OPTIONS.map((o) => `
            <button type="button" class="dur-pill" data-ldur="${o.id}" aria-pressed="${o.id === state.lightDurationId ? 'true' : 'false'}">
              ${escapeHtml(pickLang(o, state.lang))}
            </button>
          `).join('')}
        </div>
      </div>
      <div class="color-swatches">
        ${colors.map((c) => `
          <button type="button" class="swatch-btn" data-color="${c.id}" style="--swatch-glow:${c.hex};" aria-pressed="${c.id === state.lightColorId ? 'true' : 'false'}">
            <span class="swatch-dot" style="background:${c.gradient || c.hex};"></span>
            <span>${escapeHtml(pickLang(c, state.lang))}</span>
          </button>
        `).join('')}
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon sky">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M13 4v8.2a2.3 2.3 0 1 1-1.6-2.2V6.4l-4.8 1v6.3a2.3 2.3 0 1 1-1.6-2.2V5.6L13 4z" fill="currentColor"/></svg>
          </span>
          <h2>${escapeHtml(t('audioSection'))}</h2>
        </div>
        <span class="section-value" id="lbl-volume">${state.volume}/9</span>
      </div>
      <div class="control-grid" style="margin-bottom:1rem;">
        <label class="switch-row">
          <span>${escapeHtml(t('audioOn'))}</span>
          <input type="checkbox" switch id="sw-audio-on" ${state.audioOn ? 'checked' : ''}>
        </label>
        <div class="field">
          <label class="field-label" for="sel-audio-mode"><span>${escapeHtml(t('audioMode'))}</span></label>
          <select id="sel-audio-mode" class="select-input">
            ${LUMA_AUDIO_MODES.map((m) => `<option value="${m.id}" ${m.id === state.audioModeId ? 'selected' : ''}>${escapeHtml(pickLang(m, state.lang))}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="field" style="margin-bottom:1rem;">
        <label class="field-label" for="rng-volume">
          <span>${escapeHtml(t('volume'))}</span>
          <strong id="val-volume">${state.volume}/9</strong>
        </label>
        <input type="range" id="rng-volume" class="range-input" min="0" max="9" value="${state.volume}" style="--fill:${volPct}%;">
      </div>
      <div class="field">
        <span class="field-label"><span>${escapeHtml(t('duration'))}</span></span>
        <div class="duration-pills">
          ${DURATION_OPTIONS.map((o) => `
            <button type="button" class="dur-pill" data-adur="${o.id}" aria-pressed="${o.id === state.durationId ? 'true' : 'false'}">
              ${escapeHtml(pickLang(o, state.lang))}
            </button>
          `).join('')}
        </div>
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon lavender">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 6h12M4 10h9M4 14h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="15" cy="13.5" r="2.2" fill="currentColor"/></svg>
          </span>
          <h2>${escapeHtml(t('customPlaylist'))}</h2>
        </div>
        <span class="section-value" id="lbl-playlist-count">${state.playlist.length}/12</span>
      </div>
      <div class="playlist-grid">
        ${LUMA_BUILTIN_SONGS.map((s) => {
          const idx = state.playlist.indexOf(s.id);
          const selected = idx !== -1;
          return `
            <button type="button" class="song-chip" data-song="${s.id}" aria-pressed="${selected ? 'true' : 'false'}">
              <span>${escapeHtml(s.title)}</span>
              <span class="routine-star">${selected ? `#${idx + 1}` : '+'}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="routine-actions">
        <button type="button" class="btn-primary" id="btn-save-playlist">${escapeHtml(t('savePlaylist'))}</button>
        <button type="button" class="btn-ghost" id="btn-clear-playlist">${escapeHtml(t('clearPlaylist'))}</button>
      </div>
    </section>
  `;
}

async function applyQuickScene(scene) {
  haptic('MEDIUM');
  if (scene === 'bedtime') {
    state.power = true;
    state.lightOn = true;
    state.lightColorId = 7;
    state.brightness = 4;
    state.lightDurationId = 2; // 60m
    state.audioOn = true;
    state.audioModeId = 2; // Pink noise
    state.volume = 4;
    state.durationId = 2; // 60m
    await ble.sendMagicBulletCommand(3, [1], 'SET_GLOBAL_ON');
    await ble.sendMagicBulletCommand(60, [7], 'SET_LIGHT_COLOR');
    await ble.sendMagicBulletCommand(58, [4], 'SET_LED_BRIGHTNESS');
    await ble.sendMagicBulletCommand(108, [2], 'SET_SOOTHER_MODE_LIGHT_DURATION');
    await ble.sendMagicBulletCommand(66, [2], 'SET_PLAYLIST_DURATION');
    await ble.sendMagicBulletCommand(55, [4], 'SET_VOLUME');
    await ble.sendMagicBulletCommand(63, [2], 'PLAY_AUDIO');
  } else if (scene === 'story') {
    state.power = true;
    state.lightOn = true;
    state.lightColorId = 2; // Warm yellow
    state.brightness = 7;
    state.lightDurationId = 1; // 30m
    state.audioOn = false;
    await ble.sendMagicBulletCommand(3, [1], 'SET_GLOBAL_ON');
    await ble.sendMagicBulletCommand(60, [2], 'SET_LIGHT_COLOR');
    await ble.sendMagicBulletCommand(58, [7], 'SET_LED_BRIGHTNESS');
    await ble.sendMagicBulletCommand(108, [1], 'SET_SOOTHER_MODE_LIGHT_DURATION');
    await ble.sendMagicBulletCommand(56, [], 'TURN_OFF_AUDIO');
  } else if (scene === 'nightglow') {
    state.power = true;
    state.lightOn = true;
    state.lightColorId = 1; // Soft red (sleep-friendly)
    state.brightness = 2;
    state.lightDurationId = 4; // Continuous
    await ble.sendMagicBulletCommand(3, [1], 'SET_GLOBAL_ON');
    await ble.sendMagicBulletCommand(60, [1], 'SET_LIGHT_COLOR');
    await ble.sendMagicBulletCommand(58, [2], 'SET_LED_BRIGHTNESS');
    await ble.sendMagicBulletCommand(108, [4], 'SET_SOOTHER_MODE_LIGHT_DURATION');
  } else if (scene === 'alloff') {
    state.lightOn = false;
    state.audioOn = false;
    await ble.sendMagicBulletCommand(62, [], 'TURN_OFF_CLOUD_BACKLIGHT');
    await ble.sendMagicBulletCommand(56, [], 'TURN_OFF_AUDIO');
  }
  persistState();
  renderDeviceStage();
  renderControls();
  showToast(t('toastSceneApplied'));
  maybePromptSupport();
}

function wireSootherEvents(root) {
  $$('.scene-btn', root).forEach((btn) => {
    btn.addEventListener('click', () => applyQuickScene(btn.dataset.scene));
  });

  $('#sw-light-on', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    state.lightOn = e.target.checked;
    if (state.lightOn) {
      await ble.sendMagicBulletCommand(60, [state.lightColorId], 'SET_LIGHT_COLOR');
      await ble.sendMagicBulletCommand(58, [state.brightness], 'SET_LED_BRIGHTNESS');
    } else {
      await ble.sendMagicBulletCommand(62, [], 'TURN_OFF_CLOUD_BACKLIGHT');
    }
    renderDeviceStage();
  });

  $$('[data-ldur]', root).forEach((btn) => {
    btn.addEventListener('click', async () => {
      haptic('LIGHT');
      state.lightDurationId = Number(btn.dataset.ldur);
      $$('[data-ldur]', root).forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      persistState();
      await ble.sendMagicBulletCommand(108, [state.lightDurationId], 'SET_SOOTHER_MODE_LIGHT_DURATION');
      showToast(t('toastSaved'));
      maybePromptSupport();
    });
  });

  $('#rng-brightness', root)?.addEventListener('input', (e) => {
    state.brightness = Number(e.target.value);
    syncRangeFill(e.target);
    $('#val-brightness', root).textContent = `${state.brightness}/9`;
    $('#lbl-brightness', root).textContent = `${state.brightness}/9`;
    renderDeviceStage();
  });
  $('#rng-brightness', root)?.addEventListener('change', async () => {
    state.lightOn = true;
    persistState();
    await ble.sendMagicBulletCommand(58, [state.brightness], 'SET_LED_BRIGHTNESS');
  });

  $$('.swatch-btn', root).forEach((btn) => {
    btn.addEventListener('click', async () => {
      haptic('LIGHT');
      state.lightColorId = Number(btn.dataset.color);
      state.lightOn = true;
      persistState();
      $$('.swatch-btn', root).forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      const sw = $('#sw-light-on', root);
      if (sw) sw.checked = true;
      await ble.sendMagicBulletCommand(60, [state.lightColorId], 'SET_LIGHT_COLOR');
      renderDeviceStage();
      maybePromptSupport();
    });
  });

  $('#sw-audio-on', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    state.audioOn = e.target.checked;
    if (state.audioOn) {
      await ble.sendMagicBulletCommand(63, [state.audioModeId], 'PLAY_AUDIO');
      await ble.sendMagicBulletCommand(55, [state.volume], 'SET_VOLUME');
    } else {
      await ble.sendMagicBulletCommand(56, [], 'TURN_OFF_AUDIO');
    }
    renderDeviceStage();
  });

  $('#sel-audio-mode', root)?.addEventListener('change', async (e) => {
    state.audioModeId = Number(e.target.value);
    state.audioOn = true;
    persistState();
    const sw = $('#sw-audio-on', root);
    if (sw) sw.checked = true;
    await ble.sendMagicBulletCommand(63, [state.audioModeId], 'PLAY_AUDIO');
    renderDeviceStage();
    maybePromptSupport();
  });

  $('#rng-volume', root)?.addEventListener('input', (e) => {
    state.volume = Number(e.target.value);
    syncRangeFill(e.target);
    $('#val-volume', root).textContent = `${state.volume}/9`;
    $('#lbl-volume', root).textContent = `${state.volume}/9`;
  });
  $('#rng-volume', root)?.addEventListener('change', async () => {
    persistState();
    await ble.sendMagicBulletCommand(55, [state.volume], 'SET_VOLUME');
    renderDeviceStage();
  });

  $$('[data-adur]', root).forEach((btn) => {
    btn.addEventListener('click', async () => {
      haptic('LIGHT');
      state.durationId = Number(btn.dataset.adur);
      $$('[data-adur]', root).forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      persistState();
      await ble.sendMagicBulletCommand(66, [state.durationId], 'SET_PLAYLIST_DURATION');
      showToast(t('toastSaved'));
      maybePromptSupport();
    });
  });

  $$('.song-chip', root).forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('LIGHT');
      const id = Number(btn.dataset.song);
      const idx = state.playlist.indexOf(id);
      if (idx !== -1) state.playlist.splice(idx, 1);
      else if (state.playlist.length < 12) state.playlist.push(id);
      persistState();
      renderControls();
    });
  });

  $('#btn-save-playlist', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    const padded = [...state.playlist.slice(0, 12)];
    while (padded.length < 12) padded.push(0);
    await ble.sendMagicBulletCommand(64, padded, 'SET_MUSIC_PLAYLIST');
    persistState();
    showToast(t('toastSaved'));
    maybePromptSupport();
  });

  $('#btn-clear-playlist', root)?.addEventListener('click', () => {
    haptic('LIGHT');
    state.playlist = [];
    persistState();
    renderControls();
  });
}

function buildRoutinesHtml() {
  const day = state.dayRoutines[state.selectedRoutineDay];
  const activeTaskObjs = day.tasks
    .map((tid) => LUMA_TASKS.find((tk) => tk.id === tid))
    .filter(Boolean);
  return `
    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 2.5l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.7l5-.7L10 2.5z" fill="currentColor"/></svg>
          </span>
          <h2>${escapeHtml(t('liveRoutineControl'))}</h2>
        </div>
        <label class="switch-row" style="gap:0.65rem;">
          <span style="font-size:var(--text-sm);color:var(--text-muted);">${escapeHtml(t('routineModeOn'))}</span>
          <input type="checkbox" switch id="sw-routine-mode" ${state.routineModeOn ? 'checked' : ''}>
        </label>
      </div>
      ${activeTaskObjs.length ? `
        <div class="star-progress-strip">
          ${activeTaskObjs.map((task, idx) => {
            const earned = idx < state.routineProgress;
            return `
              <button type="button" class="star-step-btn ${earned ? 'earned' : ''}" data-star-step="${idx + 1}">
                <span class="star-glyph">${earned ? '★' : '☆'}</span>
                <span>${task.icon} ${escapeHtml(pickLang(task, state.lang))}</span>
              </button>
            `;
          }).join('')}
        </div>
      ` : ''}
      <div class="routine-actions" style="margin-top:0;">
        <button type="button" class="btn-primary" id="btn-start-routine">${escapeHtml(t('startRoutine'))}</button>
        <button type="button" class="btn-ghost" data-rctrl="1">${escapeHtml(t('completeTask'))}</button>
        <button type="button" class="btn-ghost" data-rctrl="0">${escapeHtml(t('prevTask'))}</button>
        <button type="button" class="btn-ghost" data-rctrl="3">${escapeHtml(t('restartRoutine'))}</button>
        <button type="button" class="btn-ghost" data-rctrl="4">${escapeHtml(t('finishAllTasks'))}</button>
        <button type="button" class="btn-ghost" data-rctrl="2">${escapeHtml(t('cancelRoutine'))}</button>
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon lavender">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6.5 2.8v3M13.5 2.8v3M3 8.5h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          </span>
          <h2>${escapeHtml(t('routineSection'))}</h2>
        </div>
        <span class="section-value">${escapeHtml(getWeekdayName(state.selectedRoutineDay, state.lang, 'long'))}</span>
      </div>
      <div class="day-pills">
        ${WEEKDAYS.map((d) => {
          const dr = state.dayRoutines[d.idx];
          const hasTasks = dr?.enabled && dr.tasks.length > 0;
          return `
            <button type="button" class="day-pill ${hasTasks ? 'has-tasks' : ''}" data-rday="${d.idx}" aria-pressed="${d.idx === state.selectedRoutineDay ? 'true' : 'false'}">
              ${escapeHtml(getWeekdayName(d.idx, state.lang, 'short'))}
            </button>
          `;
        }).join('')}
      </div>
      <div class="control-grid" style="margin-bottom:1rem;">
        <label class="switch-row">
          <span>${escapeHtml(t('routineDayActive'))}</span>
          <input type="checkbox" switch id="sw-rday-enabled" ${day.enabled ? 'checked' : ''}>
        </label>
        <div class="field">
          <label class="field-label" for="inp-rday-time"><span>${escapeHtml(t('routineStartTime'))}</span></label>
          <input type="time" id="inp-rday-time" class="time-input" value="${day.startTime}">
        </div>
      </div>
      <div class="routine-list">
        ${LUMA_TASKS.map((task) => {
          const idx = day.tasks.indexOf(task.id);
          const active = idx !== -1;
          return `
            <button type="button" class="routine-item ${active ? 'done' : ''}" data-task="${task.id}">
              <span>${task.icon} ${escapeHtml(pickLang(task, state.lang))}</span>
              <span class="routine-star">${active ? `#${idx + 1} ★` : '+'}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="routine-actions">
        <button type="button" class="btn-primary" id="btn-save-day-routine">${escapeHtml(t('saveDayRoutine'))}</button>
        <button type="button" class="btn-ghost" id="btn-copy-all-routines">${escapeHtml(t('copyAllDays'))}</button>
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon sky">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M13 4v8.2a2.3 2.3 0 1 1-1.6-2.2V6.4l-4.8 1v6.3a2.3 2.3 0 1 1-1.6-2.2V5.6L13 4z" fill="currentColor"/></svg>
          </span>
          <h2>${escapeHtml(t('routineAudioSection'))}</h2>
        </div>
        <span class="section-value" id="lbl-rvol">${state.routineVolume}/9</span>
      </div>
      <div class="control-grid">
        <label class="switch-row">
          <span>${escapeHtml(t('routineMusic'))}</span>
          <input type="checkbox" switch id="sw-rmusic" ${state.routineMusicOn ? 'checked' : ''}>
        </label>
        <label class="switch-row">
          <span>${escapeHtml(t('taskRewardSfx'))}</span>
          <input type="checkbox" switch id="sw-rtask-sfx" ${state.taskRewardSfx ? 'checked' : ''}>
        </label>
        <label class="switch-row">
          <span>${escapeHtml(t('routineRewardSfx'))}</span>
          <input type="checkbox" switch id="sw-rfin-sfx" ${state.routineRewardSfx ? 'checked' : ''}>
        </label>
        <div class="field">
          <label class="field-label" for="rng-rvol">
            <span>${escapeHtml(t('routineVolume'))}</span>
            <strong id="val-rvol">${state.routineVolume}/9</strong>
          </label>
          <input type="range" id="rng-rvol" class="range-input" min="0" max="9" value="${state.routineVolume}">
        </div>
      </div>
    </section>
  `;
}

function wireRoutineEvents(root) {
  $('#sw-routine-mode', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    state.routineModeOn = e.target.checked;
    persistState();
    await ble.sendMagicBulletCommand(88, [state.routineModeOn ? 1 : 0], 'SET_ROUTINE_MODE_STATUS');
  });

  $('#btn-start-routine', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    state.routineProgress = 0;
    await ble.sendMagicBulletCommand(123, [], 'START_ROUTINE_MODE');
    renderDeviceStage();
    showToast(t('startRoutine'));
  });

  $$('[data-rctrl]', root).forEach((btn) => {
    btn.addEventListener('click', async () => {
      haptic('LIGHT');
      const action = Number(btn.dataset.rctrl);
      const maxTasks = state.dayRoutines[state.selectedRoutineDay].tasks.length;
      if (action === 1) state.routineProgress = Math.min(maxTasks, state.routineProgress + 1);
      else if (action === 0) state.routineProgress = Math.max(0, state.routineProgress - 1);
      else if (action === 3 || action === 2) state.routineProgress = 0;
      else if (action === 4) state.routineProgress = maxTasks;
      await ble.sendMagicBulletCommand(107, [action], `ROUTINE_CONTROL_${action}`);
      renderDeviceStage();
      renderControls();
    });
  });

  $$('[data-star-step]', root).forEach((btn) => {
    btn.addEventListener('click', async () => {
      haptic('MEDIUM');
      const target = Number(btn.dataset.starStep);
      const delta = target - state.routineProgress;
      state.routineProgress = target === state.routineProgress ? Math.max(0, target - 1) : target;
      const action = delta >= 0 ? 1 : 0;
      await ble.sendMagicBulletCommand(107, [action], `ROUTINE_STAR_${state.routineProgress}`);
      renderDeviceStage();
      renderControls();
    });
  });

  $$('.day-pill', root).forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('LIGHT');
      state.selectedRoutineDay = Number(btn.dataset.rday);
      renderControls();
      renderDeviceStage();
    });
  });

  const day = state.dayRoutines[state.selectedRoutineDay];
  $('#sw-rday-enabled', root)?.addEventListener('change', (e) => {
    haptic('LIGHT');
    day.enabled = e.target.checked;
    persistState();
  });
  $('#inp-rday-time', root)?.addEventListener('change', (e) => {
    day.startTime = e.target.value || '19:00';
    persistState();
  });

  $$('.routine-item', root).forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('LIGHT');
      const id = Number(btn.dataset.task);
      const idx = day.tasks.indexOf(id);
      if (idx !== -1) day.tasks.splice(idx, 1);
      else day.tasks.push(id);
      persistState();
      renderControls();
      renderDeviceStage();
    });
  });

  $('#btn-save-day-routine', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    const wd = WEEKDAYS[state.selectedRoutineDay];
    const bytes = encodeDayRoutineBytes(day.enabled ? day.startTime : null, day.tasks);
    await ble.sendMagicBulletCommand(wd.cmd, Array.from(bytes), `SET_ROUTINE_DAY_${wd.idx}`);
    persistState();
    showToast(t('toastSaved'));
    maybePromptSupport();
  });

  $('#btn-copy-all-routines', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    for (let i = 0; i < 7; i++) {
      state.dayRoutines[i].enabled = day.enabled;
      state.dayRoutines[i].startTime = day.startTime;
      state.dayRoutines[i].tasks = [...day.tasks];
      const bytes = encodeDayRoutineBytes(day.enabled ? day.startTime : null, day.tasks);
      await ble.sendMagicBulletCommand(WEEKDAYS[i].cmd, Array.from(bytes), `SET_ROUTINE_DAY_${i}`);
    }
    persistState();
    showToast(t('toastCopied'));
  });

  const sendRoutineAudioFlags = async () => {
    const flags = reduceLowNibbles([
      0,
      state.routineMusicOn ? 1 : 0,
      state.taskRewardSfx ? 1 : 0,
      state.routineRewardSfx ? 1 : 0,
    ]);
    persistState();
    await ble.sendMagicBulletCommand(105, Array.from(flags), 'SET_ROUTINE_MUSIC_STATUS');
  };

  $('#sw-rmusic', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    state.routineMusicOn = e.target.checked;
    await sendRoutineAudioFlags();
  });
  $('#sw-rtask-sfx', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    state.taskRewardSfx = e.target.checked;
    await sendRoutineAudioFlags();
  });
  $('#sw-rfin-sfx', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    state.routineRewardSfx = e.target.checked;
    await sendRoutineAudioFlags();
  });
  $('#rng-rvol', root)?.addEventListener('input', (e) => {
    state.routineVolume = Number(e.target.value);
    syncRangeFill(e.target);
    $('#val-rvol', root).textContent = `${state.routineVolume}/9`;
    $('#lbl-rvol', root).textContent = `${state.routineVolume}/9`;
  });
  $('#rng-rvol', root)?.addEventListener('change', async () => {
    persistState();
    await ble.sendMagicBulletCommand(119, [state.routineVolume], 'SET_ROUTINE_MODE_VOLUME');
  });
}

function buildScheduleHtml() {
  const todayIdx = new Date().getDay();
  const todaySched = state.schedules[todayIdx];
  const napBadgeText = state.napActive ? (formatNapRemaining() || t('playing')) : t('off');
  return `
    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon mint">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 7.5V11l2.5 1.5M4.5 4L2.5 6M15.5 4l2 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          </span>
          <h2>${escapeHtml(t('scheduleSection'))}</h2>
        </div>
        <label class="switch-row" style="gap:0.65rem;">
          <span style="font-size:var(--text-sm);color:var(--text-muted);">${escapeHtml(t('r2rEnable'))}</span>
          <input type="checkbox" switch id="sw-r2r-enable" ${state.r2rEnabled ? 'checked' : ''}>
        </label>
      </div>

      ${todaySched ? `
        <div class="today-schedule-strip">
          <span>${escapeHtml(getWeekdayName(todayIdx, state.lang, 'long'))}</span>
          <span class="today-schedule-times">
            ${todaySched.enabled && state.r2rEnabled
              ? `<span>🌙 ${escapeHtml(todaySched.bedtime)}</span><span>☀️ ${escapeHtml(todaySched.wakeTime)}</span>`
              : `<span>${escapeHtml(t('off'))}</span>`}
          </span>
        </div>
      ` : ''}

      <div class="field" style="margin-bottom:1rem; max-width:340px;">
        <label class="field-label" for="sel-alarm-sfx"><span>${escapeHtml(t('alarmSound'))}</span></label>
        <select id="sel-alarm-sfx" class="select-input">
          ${ALARM_SFX_OPTIONS.map((o) => `<option value="${o.id}" ${o.id === state.alarmSfxId ? 'selected' : ''}>${escapeHtml(pickLang(o, state.lang))}</option>`).join('')}
        </select>
      </div>

      <div class="schedule-head">
        <span>${escapeHtml(t('colDay'))}</span>
        <span>${escapeHtml(t('colBedtime'))}</span>
        <span>${escapeHtml(t('colWake'))}</span>
        <span>${escapeHtml(t('colAlarm'))}</span>
      </div>
      <div class="schedule-table">
        ${state.schedules.map((s) => `
          <div class="schedule-row ${s.enabled ? '' : 'disabled'}" data-sday="${s.dayIdx}">
            <label class="schedule-day-toggle">
              <input type="checkbox" class="sday-enable" ${s.enabled ? 'checked' : ''}>
              <span>${escapeHtml(getWeekdayName(s.dayIdx, state.lang, 'long'))}</span>
            </label>
            <input type="time" class="time-input sday-bed" value="${s.bedtime}" aria-label="${escapeHtml(t('colBedtime'))}">
            <input type="time" class="time-input sday-wake" value="${s.wakeTime}" aria-label="${escapeHtml(t('colWake'))}">
            <select class="select-input sday-alarm" aria-label="${escapeHtml(t('colAlarm'))}">
              ${ALARM_OFFSET_OPTIONS.map((o) => `<option value="${o.id}" ${o.id === s.alarmOffsetId ? 'selected' : ''}>${escapeHtml(pickLang(o, state.lang))}</option>`).join('')}
            </select>
          </div>
        `).join('')}
      </div>
      <div class="routine-actions">
        <button type="button" class="btn-primary" id="btn-save-schedule">${escapeHtml(t('saveSchedule'))}</button>
        <button type="button" class="btn-ghost" id="btn-copy-weekdays">${escapeHtml(t('copyMonToWeekdays'))}</button>
        <button type="button" class="btn-ghost" id="btn-copy-all-schedule">${escapeHtml(t('copyAllSchedule'))}</button>
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon rose">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M13.8 12.9A5.8 5.8 0 0 1 7.1 6.2a5.8 5.8 0 1 0 6.7 6.7z" fill="currentColor"/></svg>
          </span>
          <h2>${escapeHtml(t('napSection'))}</h2>
        </div>
        <span class="section-value" id="lbl-nap-badge">${escapeHtml(napBadgeText)}</span>
      </div>
      <div class="control-grid">
        <div class="field">
          <label class="field-label" for="sel-nap-dur"><span>${escapeHtml(t('napDuration'))}</span></label>
          <select id="sel-nap-dur" class="select-input">
            ${NAP_DURATION_OPTIONS.map((o) => `<option value="${o.id}" ${o.id === state.napDurationId ? 'selected' : ''}>${escapeHtml(pickLang(o, state.lang))}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="sel-nap-alarm"><span>${escapeHtml(t('napAlarm'))}</span></label>
          <select id="sel-nap-alarm" class="select-input">
            ${ALARM_OFFSET_OPTIONS.map((o) => `<option value="${o.id}" ${o.id === state.napAlarmId ? 'selected' : ''}>${escapeHtml(pickLang(o, state.lang))}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="routine-actions">
        <button type="button" class="btn-primary" id="btn-start-nap">${escapeHtml(t('startNap'))}</button>
        <button type="button" class="btn-ghost" id="btn-stop-nap">${escapeHtml(t('stopNap'))}</button>
      </div>
    </section>
  `;
}

function wireScheduleEvents(root) {
  $('#sw-r2r-enable', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    state.r2rEnabled = e.target.checked;
    persistState();
    await ble.sendMagicBulletCommand(68, [state.r2rEnabled ? 1 : 0], 'SET_R2R_STATUS');
  });

  $('#sel-alarm-sfx', root)?.addEventListener('change', (e) => {
    state.alarmSfxId = Number(e.target.value);
    persistState();
  });

  $$('.schedule-row', root).forEach((row) => {
    const idx = Number(row.dataset.sday);
    const s = state.schedules[idx];
    $('.sday-enable', row)?.addEventListener('change', (e) => {
      s.enabled = e.target.checked;
      row.classList.toggle('disabled', !s.enabled);
      persistState();
    });
    $('.sday-bed', row)?.addEventListener('change', (e) => {
      s.bedtime = e.target.value || '19:30';
      persistState();
    });
    $('.sday-wake', row)?.addEventListener('change', (e) => {
      s.wakeTime = e.target.value || '07:00';
      persistState();
    });
    $('.sday-alarm', row)?.addEventListener('change', (e) => {
      s.alarmOffsetId = Number(e.target.value);
      persistState();
    });
  });

  $('#btn-copy-weekdays', root)?.addEventListener('click', () => {
    haptic('LIGHT');
    const mon = state.schedules[1];
    for (let i = 2; i <= 5; i++) {
      state.schedules[i].enabled = mon.enabled;
      state.schedules[i].bedtime = mon.bedtime;
      state.schedules[i].wakeTime = mon.wakeTime;
      state.schedules[i].alarmOffsetId = mon.alarmOffsetId;
    }
    persistState();
    renderControls();
    showToast(t('toastCopied'));
  });

  $('#btn-copy-all-schedule', root)?.addEventListener('click', () => {
    haptic('LIGHT');
    const mon = state.schedules[1];
    for (let i = 0; i < 7; i++) {
      state.schedules[i].enabled = mon.enabled;
      state.schedules[i].bedtime = mon.bedtime;
      state.schedules[i].wakeTime = mon.wakeTime;
      state.schedules[i].alarmOffsetId = mon.alarmOffsetId;
    }
    persistState();
    renderControls();
    showToast(t('toastCopied'));
  });

  $('#btn-save-schedule', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    const sleepyBytes = [];
    const r2rBytes = [];
    const alarmNibbles = [];
    for (const s of state.schedules) {
      if (s.enabled) {
        const [bh, bm] = s.bedtime.split(':').map(Number);
        const [wh, wm] = s.wakeTime.split(':').map(Number);
        sleepyBytes.push(toBcd(bh), toBcd(bm));
        r2rBytes.push(toBcd(wh), toBcd(wm));
        alarmNibbles.push(s.alarmOffsetId);
      } else {
        sleepyBytes.push(0xff, 0xff);
        r2rBytes.push(0xff, 0xff);
        alarmNibbles.push(9);
      }
    }
    alarmNibbles.push(state.alarmSfxId);
    const alarmPayload = reduceLowNibbles(alarmNibbles);

    await ble.sendMagicBulletCommand(72, sleepyBytes, 'SET_SLEEPY_TIMES');
    await ble.sendMagicBulletCommand(70, r2rBytes, 'SET_R2R_TIMES');
    await ble.sendMagicBulletCommand(74, Array.from(alarmPayload), 'SET_R2R_ALARMS');
    persistState();
    showToast(t('toastSaved'));
    maybePromptSupport();
  });

  $('#sel-nap-dur', root)?.addEventListener('change', (e) => {
    state.napDurationId = Number(e.target.value);
    persistState();
  });

  $('#sel-nap-alarm', root)?.addEventListener('change', async (e) => {
    state.napAlarmId = Number(e.target.value);
    persistState();
    await ble.sendMagicBulletCommand(79, [state.napAlarmId], 'SET_NAP_TIME_ALARM');
  });

  $('#btn-start-nap', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    const mins = NAP_MINUTES_BY_ID[state.napDurationId] || 60;
    state.napActive = true;
    state.napEndsAt = Date.now() + mins * 60 * 1000;
    persistState();
    await ble.sendMagicBulletCommand(79, [state.napAlarmId], 'SET_NAP_TIME_ALARM');
    await ble.sendMagicBulletCommand(77, [state.napDurationId], 'START_NAP_TIME');
    renderControls();
    renderDeviceStage();
    showToast(t('toastNapStarted'));
  });

  $('#btn-stop-nap', root)?.addEventListener('click', async () => {
    haptic('LIGHT');
    state.napActive = false;
    state.napEndsAt = 0;
    persistState();
    await ble.sendMagicBulletCommand(77, [0], 'STOP_NAP_TIME');
    renderControls();
    renderDeviceStage();
    showToast(t('toastNapStopped'));
  });
}

function buildClockHtml() {
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const todayIdx = now.getDay();

  return `
    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 6v4l2.8 1.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          </span>
          <h2>${escapeHtml(t('clockSection'))}</h2>
        </div>
        <span class="section-value" id="lbl-clock-br">${state.clockBrightness}/9</span>
      </div>
      <div class="control-grid">
        <label class="switch-row">
          <span>${escapeHtml(t('clockDisplayOn'))}</span>
          <input type="checkbox" switch id="sw-clock-on" ${state.clockDisplayOn ? 'checked' : ''}>
        </label>
        <div class="field">
          <label class="field-label" for="sel-clock-fmt"><span>${escapeHtml(t('clockFormat'))}</span></label>
          <select id="sel-clock-fmt" class="select-input">
            <option value="24" ${state.clock24h ? 'selected' : ''}>${escapeHtml(t('clock24h'))}</option>
            <option value="12" ${!state.clock24h ? 'selected' : ''}>${escapeHtml(t('clock12h'))}</option>
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="rng-clock-br">
            <span>${escapeHtml(t('clockBrightness'))}</span>
            <strong id="val-clock-br">${state.clockBrightness}/9</strong>
          </label>
          <input type="range" id="rng-clock-br" class="range-input" min="0" max="9" value="${state.clockBrightness}">
        </div>
      </div>
      <div class="routine-actions">
        <button type="button" class="btn-primary" id="btn-save-clock">${escapeHtml(t('saveClock'))}</button>
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon sky">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4.5 10a5.5 5.5 0 0 1 9.5-3.8M15.5 10a5.5 5.5 0 0 1-9.5 3.8M14 3.5v3h-3M6 16.5v-3h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
          <h2>${escapeHtml(t('timeSyncSection'))}</h2>
        </div>
      </div>
      <div class="control-grid">
        <div class="field">
          <label class="field-label" for="inp-manual-time"><span>${escapeHtml(t('manualTime'))}</span></label>
          <input type="time" id="inp-manual-time" class="time-input" value="${hhmm}">
        </div>
        <div class="field">
          <label class="field-label" for="sel-manual-day"><span>${escapeHtml(t('manualDay'))}</span></label>
          <select id="sel-manual-day" class="select-input">
            ${WEEKDAYS.map((d) => `<option value="${d.idx}" ${d.idx === todayIdx ? 'selected' : ''}>${escapeHtml(getWeekdayName(d.idx, state.lang, 'long'))}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="routine-actions">
        <button type="button" class="btn-primary" id="btn-sync-now">${escapeHtml(t('syncNow'))}</button>
        <button type="button" class="btn-ghost" id="btn-send-manual-time">${escapeHtml(t('sendManualTime'))}</button>
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <div class="section-title-wrap">
          <span class="section-icon lavender">
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 6h12M4 10h12M4 14h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="7" cy="6" r="1.8" fill="currentColor"/><circle cx="13" cy="10" r="1.8" fill="currentColor"/><circle cx="9" cy="14" r="1.8" fill="currentColor"/></svg>
          </span>
          <h2>${escapeHtml(t('advancedSection'))}</h2>
        </div>
      </div>
      <div class="control-grid">
        <div class="field">
          <label class="field-label" for="sel-prescaler"><span>${escapeHtml(t('prescalerLabel'))}</span></label>
          <select id="sel-prescaler" class="select-input">
            <option value="0" ${state.prescaler === 0 ? 'selected' : ''}>${escapeHtml(t('prescalerNormal'))}</option>
            <option value="1" ${state.prescaler === 1 ? 'selected' : ''}>${escapeHtml(t('prescaler10x'))}</option>
            <option value="2" ${state.prescaler === 2 ? 'selected' : ''}>${escapeHtml(t('prescaler60x'))}</option>
            <option value="3" ${state.prescaler === 3 ? 'selected' : ''}>${escapeHtml(t('prescaler3600x'))}</option>
          </select>
        </div>
      </div>
      <div class="routine-actions">
        <button type="button" class="btn-ghost" id="btn-refresh-device">${escapeHtml(t('refreshDevice'))}</button>
        <button type="button" class="btn-ghost" id="btn-reboot-device">${escapeHtml(t('rebootDevice'))}</button>
      </div>
    </section>

    <section class="control-section mobile-specs-card">
      <dl class="device-specs" style="margin:0; padding:0; border:none;">
        <div>
          <dt>${escapeHtml(t('connection'))}</dt>
          <dd>${escapeHtml(state.connected ? `${state.nativeBle ? t('nativeBleStatus') : t('bleStatus')} (${state.bleName})` : t('demoStatus'))}</dd>
        </div>
        <div>
          <dt>${escapeHtml(t('protocol'))}</dt>
          <dd>${state.device.protocol === 'magic-bullet' ? 'MagicBullet · MPID P-256' : state.device.protocol === 'magic-wand' ? 'MagicWand · MPID P-256' : 'Classic GATT'}</dd>
        </div>
        <div>
          <dt>${escapeHtml(t('productCode'))}</dt>
          <dd>${state.device.code.toUpperCase()}</dd>
        </div>
        ${(state.firmwareVersion || state.batteryMv !== null) ? `
          <div>
            <dt>${escapeHtml(t('firmwareLabel'))}</dt>
            <dd>${escapeHtml([state.firmwareVersion ? `v${state.firmwareVersion}` : '', state.batteryMv !== null ? `${(state.batteryMv / 1000).toFixed(2)} V` : ''].filter(Boolean).join(' · '))}</dd>
          </div>
        ` : ''}
      </dl>
    </section>
  `;
}

function wireClockEvents(root) {
  $('#sw-clock-on', root)?.addEventListener('change', (e) => {
    haptic('LIGHT');
    state.clockDisplayOn = e.target.checked;
    persistState();
    renderDeviceStage();
  });
  $('#sel-clock-fmt', root)?.addEventListener('change', (e) => {
    state.clock24h = e.target.value === '24';
    persistState();
    renderDeviceStage();
  });
  $('#rng-clock-br', root)?.addEventListener('input', (e) => {
    state.clockBrightness = Number(e.target.value);
    syncRangeFill(e.target);
    $('#val-clock-br', root).textContent = `${state.clockBrightness}/9`;
    $('#lbl-clock-br', root).textContent = `${state.clockBrightness}/9`;
  });

  $('#btn-save-clock', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    const payload = reduceLowNibbles([
      0,
      state.clockDisplayOn ? 1 : 0,
      state.clockBrightness,
      state.clock24h ? 1 : 0,
    ]);
    await ble.sendMagicBulletCommand(121, Array.from(payload), 'SET_CLOCK_SETTINGS');
    persistState();
    renderDeviceStage();
    showToast(t('toastSaved'));
  });

  $('#btn-sync-now', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    const now = new Date();
    const payload = [
      toBcd(now.getHours()),
      toBcd(now.getMinutes()),
      toBcd(now.getSeconds()),
      toBcd(now.getDay() + 1),
    ];
    await ble.sendMagicBulletCommand(48, payload, 'SET_CURRENT_DATE');
    showToast(t('toastClockSynced'));
  });

  $('#btn-send-manual-time', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    const timeVal = $('#inp-manual-time', root)?.value || '19:00';
    const [h, m] = timeVal.split(':').map(Number);
    const dayIdx = Number($('#sel-manual-day', root)?.value || 0);
    const payload = [toBcd(h), toBcd(m), toBcd(0), toBcd(dayIdx + 1)];
    await ble.sendMagicBulletCommand(48, payload, 'SET_CURRENT_DATE_MANUAL');
    showToast(t('toastClockSynced'));
  });

  $('#sel-prescaler', root)?.addEventListener('change', async (e) => {
    state.prescaler = Number(e.target.value);
    await ble.sendMagicBulletCommand(82, [state.prescaler], 'SET_TIME_PRESCALER');
    showToast(t('toastSaved'));
  });

  $('#btn-refresh-device', root)?.addEventListener('click', async () => {
    haptic('LIGHT');
    await ble.sendMagicBulletCommand(83, [], 'REQUEST_GLOBAL_STATE');
    await ble.sendMagicBulletCommand(122, [], 'REQUEST_CLOCK_SETTINGS');
    await ble.sendMagicBulletCommand(71, [], 'REQUEST_R2R_TIMES');
    await ble.sendMagicBulletCommand(73, [], 'REQUEST_SLEEPY_TIMES');
    await ble.sendMagicBulletCommand(75, [], 'REQUEST_R2R_ALARMS');
    await ble.requestMagicDiagnostics();
    showToast(t('refreshDevice'));
  });

  $('#btn-reboot-device', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    await ble.rebootMagicDevice();
    showToast(t('toastReboot'));
  });
}

function renderWhisperControls(root) {
  const w = state.whisper;
  root.innerHTML = `
    <section class="control-section">
      <div class="section-head">
        <h2>${escapeHtml(t('soothingResponse'))}</h2>
      </div>
      <div class="control-grid">
        <label class="switch-row">
          <span>${escapeHtml(t('crySensor'))}</span>
          <input type="checkbox" switch id="sw-w-cry" ${w.cryEnabled ? 'checked' : ''}>
        </label>
        <label class="switch-row">
          <span>${escapeHtml(t('checkLight'))}</span>
          <input type="checkbox" switch id="sw-w-check" ${w.checkLight ? 'checked' : ''}>
        </label>
        <label class="switch-row">
          <span>${escapeHtml(t('floorLight'))}</span>
          <input type="checkbox" switch id="sw-w-floor" ${w.floorLight ? 'checked' : ''}>
        </label>
        <label class="switch-row">
          <span>${escapeHtml(t('panelLight'))}</span>
          <input type="checkbox" switch id="sw-w-panel" ${w.panelLight ? 'checked' : ''}>
        </label>
      </div>
      <div class="routine-actions">
        <button type="button" class="btn-ghost" id="btn-w-sim-cry">${escapeHtml(t('simCry'))}</button>
        <button type="button" class="btn-ghost" id="btn-w-sim-motion">${escapeHtml(t('simMotion'))}</button>
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <h2>${escapeHtml(t('audioSection'))}</h2>
        <span class="section-value" id="lbl-wvol">${w.volume}/9</span>
      </div>
      <div class="control-grid">
        <div class="field">
          <label class="field-label" for="sel-w-audio"><span>${escapeHtml(t('audioMode'))}</span></label>
          <select id="sel-w-audio" class="select-input">
            ${LUMA_AUDIO_MODES.map((m) => `<option value="${m.id}" ${m.id === w.audioModeId ? 'selected' : ''}>${escapeHtml(pickLang(m, state.lang))}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="rng-w-vol">
            <span>${escapeHtml(t('volume'))}</span>
            <strong id="val-wvol">${w.volume}/9</strong>
          </label>
          <input type="range" id="rng-w-vol" class="range-input" min="0" max="9" value="${w.volume}">
        </div>
      </div>
    </section>
  `;

  $('#sw-w-cry', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    w.cryEnabled = e.target.checked;
    await ble.sendMagicWandCommand(0x0010, [w.cryEnabled ? 1 : 0], 'WHISPER_CRY_SENSOR');
    renderDeviceStage();
  });
  $('#sw-w-check', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    w.checkLight = e.target.checked;
    await ble.sendMagicWandCommand(0x0011, [w.checkLight ? 1 : 0], 'WHISPER_CHECK_LIGHT');
    renderDeviceStage();
  });
  $('#sw-w-floor', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    w.floorLight = e.target.checked;
    await ble.sendMagicWandCommand(0x0012, [w.floorLight ? 1 : 0], 'WHISPER_FLOOR_LIGHT');
    renderDeviceStage();
  });
  $('#sw-w-panel', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    w.panelLight = e.target.checked;
    await ble.sendMagicWandCommand(0x0013, [w.panelLight ? 1 : 0], 'WHISPER_PANEL_LIGHT');
    renderDeviceStage();
  });
  $('#btn-w-sim-cry', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    await ble.sendMagicWandCommand(0x0020, [1], 'WHISPER_SIMULATE_CRY');
    showToast(t('simCry'));
  });
  $('#btn-w-sim-motion', root)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    await ble.sendMagicWandCommand(0x0021, [1], 'WHISPER_SIMULATE_MOTION');
    showToast(t('simMotion'));
  });
  $('#sel-w-audio', root)?.addEventListener('change', async (e) => {
    w.audioModeId = Number(e.target.value);
    await ble.sendMagicWandCommand(0x0030, [w.audioModeId], 'WHISPER_AUDIO_MODE');
  });
  $('#rng-w-vol', root)?.addEventListener('input', (e) => {
    w.volume = Number(e.target.value);
    syncRangeFill(e.target);
    $('#val-wvol', root).textContent = `${w.volume}/9`;
    $('#lbl-wvol', root).textContent = `${w.volume}/9`;
  });
  $('#rng-w-vol', root)?.addEventListener('change', async () => {
    await ble.sendMagicWandCommand(0x0031, [w.volume], 'WHISPER_VOLUME');
  });
}

function renderClassicControls(root) {
  const f = state.device.features || {};
  const c = state.classic;

  root.innerHTML = `
    ${f.swing ? `
      <section class="control-section">
        <div class="section-head">
          <h2>${escapeHtml(t('motionSection'))}</h2>
          <span class="section-value">${c.speed === 0 ? t('off') : `${c.speed}/6`}</span>
        </div>
        <div class="step-strip">
          ${[0, 1, 2, 3, 4, 5, 6].map((spd) => `
            <label class="step-option">
              <input type="radio" name="classic-speed" value="${spd}" ${c.speed === spd ? 'checked' : ''}>
              <span>${spd === 0 ? escapeHtml(t('off')) : spd}</span>
            </label>
          `).join('')}
        </div>
      </section>
    ` : ''}

    <section class="control-section">
      <div class="section-head">
        <h2>${escapeHtml(t('lightSection'))}</h2>
      </div>
      <div class="control-grid">
        ${f.mobile ? `
          <label class="switch-row">
            <span>${escapeHtml(t('mobileAccessory'))}</span>
            <input type="checkbox" switch id="sw-c-mobile" ${c.mobile ? 'checked' : ''}>
          </label>` : ''}
        ${f.vibe ? `
          <label class="switch-row">
            <span>${escapeHtml(t('vibration'))}</span>
            <input type="checkbox" switch id="sw-c-vibe" ${c.vibe ? 'checked' : ''}>
          </label>` : ''}
        ${f.projector ? `
          <label class="switch-row">
            <span>${escapeHtml(t('projector'))}</span>
            <input type="checkbox" switch id="sw-c-proj" ${c.projector ? 'checked' : ''}>
          </label>` : ''}
        ${f.nightlight ? `
          <label class="switch-row">
            <span>${escapeHtml(t('lightOn'))}</span>
            <input type="checkbox" switch id="sw-c-light" ${c.nightlight ? 'checked' : ''}>
          </label>` : ''}
        ${f.mic ? `
          <label class="switch-row">
            <span>${escapeHtml(t('microphone'))}</span>
            <input type="checkbox" switch id="sw-c-mic" ${c.mic ? 'checked' : ''}>
          </label>` : ''}
      </div>
    </section>

    <section class="control-section">
      <div class="section-head">
        <h2>${escapeHtml(t('audioSection'))}</h2>
        <span class="section-value" id="lbl-cvol">${c.volume}/9</span>
      </div>
      <div class="control-grid">
        <div class="field">
          <label class="field-label" for="sel-c-audio"><span>${escapeHtml(t('audioMode'))}</span></label>
          <select id="sel-c-audio" class="select-input">
            ${LUMA_AUDIO_MODES.map((m) => `<option value="${m.id}" ${m.id === c.audioModeId ? 'selected' : ''}>${escapeHtml(pickLang(m, state.lang))}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="rng-c-vol">
            <span>${escapeHtml(t('volume'))}</span>
            <strong id="val-cvol">${c.volume}/9</strong>
          </label>
          <input type="range" id="rng-c-vol" class="range-input" min="0" max="9" value="${c.volume}">
        </div>
      </div>
    </section>
  `;

  $$('input[name="classic-speed"]', root).forEach((radio) => {
    radio.addEventListener('change', async (e) => {
      haptic('LIGHT');
      c.speed = Number(e.target.value);
      await ble.sendClassicAttribute(10, c.speed, 'SWING_SPEED');
      renderControls();
      renderDeviceStage();
    });
  });

  $('#sw-c-mobile', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    c.mobile = e.target.checked;
    await ble.sendClassicAttribute(11, c.mobile ? 1 : 0, 'MOBILE');
    renderDeviceStage();
  });
  $('#sw-c-vibe', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    c.vibe = e.target.checked;
    await ble.sendClassicAttribute(12, c.vibe ? 1 : 0, 'VIBRATION');
    renderDeviceStage();
  });
  $('#sw-c-proj', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    c.projector = e.target.checked;
    await ble.sendClassicAttribute(13, c.projector ? 1 : 0, 'PROJECTOR');
    renderDeviceStage();
  });
  $('#sw-c-light', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    c.nightlight = e.target.checked;
    await ble.sendClassicAttribute(14, c.nightlight ? 1 : 0, 'NIGHTLIGHT');
    renderDeviceStage();
  });
  $('#sw-c-mic', root)?.addEventListener('change', async (e) => {
    haptic('LIGHT');
    c.mic = e.target.checked;
    await ble.sendClassicAttribute(15, c.mic ? 1 : 0, 'MICROPHONE');
  });
  $('#sel-c-audio', root)?.addEventListener('change', async (e) => {
    c.audioModeId = Number(e.target.value);
    await ble.sendClassicAttribute(20, c.audioModeId, 'AUDIO_MODE');
  });
  $('#rng-c-vol', root)?.addEventListener('input', (e) => {
    c.volume = Number(e.target.value);
    syncRangeFill(e.target);
    $('#val-cvol', root).textContent = `${c.volume}/9`;
    $('#lbl-cvol', root).textContent = `${c.volume}/9`;
  });
  $('#rng-c-vol', root)?.addEventListener('change', async () => {
    await ble.sendClassicAttribute(21, c.volume, 'VOLUME');
  });
}

// ==================== NATIVE BLE SCANNER DIALOG ====================

const scannedDevices = new Map();
let scanTimeout = null;

function renderScanResults() {
  const list = $('#ble-scan-list');
  if (!list) return;
  const items = Array.from(scannedDevices.values()).sort((a, b) => (b.rssi ?? -999) - (a.rssi ?? -999));
  if (!items.length) {
    list.innerHTML = `<p class="dialog-desc" style="margin:0;">${escapeHtml(t('bleNoDevices'))}</p>`;
    return;
  }
  list.innerHTML = items.map((d) => `
    <button type="button" class="scan-item" data-devid="${escapeHtml(d.deviceId)}" data-devname="${escapeHtml(d.name || d.deviceId)}">
      <div class="scan-item-meta">
        <span class="scan-item-name">${escapeHtml(d.name || 'Smart Connect BLE')}</span>
        <span class="scan-item-id">${escapeHtml(d.deviceId)}${d.rssi !== null ? ` · ${d.rssi} dBm` : ''}</span>
      </div>
      <span class="btn-primary" style="min-height:32px; padding:0.25rem 0.7rem;">${escapeHtml(t('bleConnectBtn'))}</span>
    </button>
  `).join('');

  $$('.scan-item', list).forEach((btn) => {
    btn.addEventListener('click', async () => {
      haptic('MEDIUM');
      const id = btn.dataset.devid;
      const name = btn.dataset.devname;
      $('#ble-scan-status').textContent = `${t('connectBle')}…`;
      try {
        await ble.connectNativeDevice(id, name);
        closeTopLayer($('#ble-scan-dialog'));
        showToast(t('toastConnected'));
      } catch (err) {
        ble.log('warn', err?.message || String(err));
        showToast(err?.message || 'Bluetooth error');
      }
    });
  });
}

function renderReconnectSlot() {
  const slot = $('#ble-reconnect-slot');
  if (!slot) return;
  const last = ble.getLastNativeDevice();
  if (!last || !SmartConnectBLE.isNativeCapacitor()) {
    slot.innerHTML = '';
    return;
  }
  slot.innerHTML = `
    <div class="reconnect-card">
      <div class="scan-item-meta">
        <span class="scan-item-name">${escapeHtml(last.bleName || last.deviceId)}</span>
        <span class="scan-item-id">${escapeHtml(last.deviceId)}</span>
      </div>
      <button type="button" class="btn-primary" id="btn-ble-quick-reconnect" style="min-height:34px; padding:0.28rem 0.78rem;">${escapeHtml(t('bleConnectBtn'))}</button>
    </div>
  `;
  $('#btn-ble-quick-reconnect', slot)?.addEventListener('click', async () => {
    haptic('MEDIUM');
    $('#ble-scan-status').textContent = `${t('connectBle')}…`;
    try {
      await ble.connectNativeDevice(last.deviceId, last.bleName);
      closeTopLayer($('#ble-scan-dialog'));
      showToast(t('toastConnected'));
    } catch (err) {
      ble.log('warn', err?.message || String(err));
      showToast(err?.message || 'Bluetooth error');
    }
  });
}

async function openNativeBleScanner(acceptAll = false) {
  const dialog = $('#ble-scan-dialog');
  if (!dialog) return;
  scannedDevices.clear();
  renderReconnectSlot();
  renderScanResults();
  $('#ble-scan-status').textContent = t('bleScanning');
  if (!dialog.open) dialog.showModal();

  clearTimeout(scanTimeout);
  try {
    await ble.startNativeScan((found) => {
      scannedDevices.set(found.deviceId, found);
      renderScanResults();
    }, acceptAll);
    scanTimeout = setTimeout(async () => {
      await ble.stopNativeScan();
      if ($('#ble-scan-status')) $('#ble-scan-status').textContent = '';
    }, 10000);
  } catch (err) {
    $('#ble-scan-status').textContent = err?.message || 'Bluetooth error';
    ble.log('warn', err?.message || String(err));
  }
}

function renderBleLogs() {
  const list = $('#ble-log-list');
  if (!list) return;
  if (!ble.logs.length) {
    list.innerHTML = `<p class="dialog-desc" style="margin:0;">${escapeHtml(t('noLogsYet'))}</p>`;
    return;
  }
  list.innerHTML = ble.logs.map((entry) => `
    <div class="log-entry">
      <span>${escapeHtml(entry.ts)}</span>
      <span class="log-dir ${escapeHtml(entry.direction)}">${escapeHtml(entry.direction)}</span>
      <div>
        <span>${escapeHtml(entry.label)}</span>
        ${entry.hex ? `<code class="log-hex">${escapeHtml(entry.hex)}</code>` : ''}
      </div>
    </div>
  `).join('');
}

function initDialogLightDismissFallback() {
  const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;

  $$('dialog').forEach((dialog) => {
    // Route native close requests (Esc, closedby light dismiss) through animated closeTopLayer
    dialog.addEventListener('cancel', (event) => {
      if (!supportsTopLayerExit()) {
        event.preventDefault();
        closeTopLayer(dialog);
      }
    });

    // Route form[method="dialog"] close buttons smoothly on browsers without native top-layer exit
    dialog.addEventListener('submit', (event) => {
      if (event.target?.method === 'dialog' && !supportsTopLayerExit()) {
        event.preventDefault();
        closeTopLayer(dialog);
      }
    });

    // Mandatory fallback for browsers without <dialog closedby="any"> support (e.g. Safari)
    if (!supportsClosedBy && dialog.getAttribute('closedby') === 'any') {
      dialog.addEventListener('click', (e) => {
        if (e.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        if (!inside) closeTopLayer(dialog);
      });
    }
  });

  $('#ble-scan-dialog')?.addEventListener('close', () => {
    clearTimeout(scanTimeout);
    ble.stopNativeScan();
  });
}

let swReady = false;
function updateOfflineBadge() {
  const el = $('#spec-offline');
  if (!el) return;
  if (SmartConnectBLE.isNativeCapacitor()) {
    el.textContent = t('offlineReady');
    return;
  }
  if (!navigator.onLine) el.textContent = t('offlineActive');
  else if (swReady) el.textContent = t('offlineReady');
  else el.textContent = t('offlineInstalling');
}

function initPwaSupport() {
  window.addEventListener('online', updateOfflineBadge);
  window.addEventListener('offline', updateOfflineBadge);

  if (SmartConnectBLE.isNativeCapacitor()) return;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .then((reg) => {
        if (reg.active) {
          swReady = true;
          updateOfflineBadge();
        }
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'activated') {
              swReady = true;
              updateOfflineBadge();
            }
          });
        });
      })
      .catch(() => {
        swReady = false;
        updateOfflineBadge();
      });

    navigator.serviceWorker.ready.then(() => {
      swReady = true;
      updateOfflineBadge();
    });
  }

  const installBtn = $('#btn-install-app');
  if (!installBtn) return;

  const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  let deferredPrompt = null;

  if (!isStandalone && typeof navigator.install === 'function') {
    installBtn.hidden = false;
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!isStandalone) installBtn.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installBtn.hidden = true;
  });

  installBtn.addEventListener('click', async () => {
    if (installBtn.getAttribute('aria-disabled') === 'true') return;
    installBtn.setAttribute('aria-disabled', 'true');
    try {
      if (typeof navigator.install === 'function') {
        await navigator.install();
      } else if (deferredPrompt) {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
      }
    } catch { /* dismissed */ }
    installBtn.removeAttribute('aria-disabled');
  });
}

async function handleBleConnect(acceptAll = false) {
  haptic('MEDIUM');
  if (state.connected) {
    await ble.disconnect();
    return;
  }
  if (SmartConnectBLE.isNativeCapacitor()) {
    await openNativeBleScanner(acceptAll);
    return;
  }
  if (!SmartConnectBLE.isWebBluetoothSupported()) {
    showToast(t('bleUnsupportedIos'));
    return;
  }
  try {
    await ble.connectHardware(acceptAll);
    showToast(t('toastConnected'));
  } catch (err) {
    if (err?.name !== 'NotFoundError') {
      ble.log('warn', err?.message || String(err));
      showToast(err?.message || 'Bluetooth error');
    }
  }
}

let nativeAdsWired = false;
async function syncNativeAds() {
  const Ads = window.Capacitor?.Plugins?.LumaNativeAds;
  if (!Ads || !window.Capacitor?.isNativePlatform?.()) return;

  if (!nativeAdsWired && typeof Ads.addListener === 'function') {
    nativeAdsWired = true;
    Ads.addListener('adLayoutChanged', (info) => {
      const visible = Boolean(info?.visible && info?.heightDp > 0);
      document.documentElement.style.setProperty('--native-ad-inset', visible ? `${info.heightDp}px` : '0px');
      document.documentElement.classList.toggle('has-native-ad', visible);
    }).catch(() => {});
  }

  try {
    if (support.hasDonated) {
      await Ads.hideNativeAd();
    } else {
      await Ads.showNativeAd();
    }
  } catch { /* ignore ad errors */ }
}

function init() {
  if (!('switch' in HTMLInputElement.prototype)) {
    document.documentElement.classList.add('no-native-switch');
  }

  hydrateState();
  initNativeChrome();

  $('#btn-open-picker')?.addEventListener('click', () => {
    haptic('LIGHT');
    $('#device-picker-dialog')?.showModal();
  });

  $('#btn-open-lang')?.addEventListener('click', () => {
    haptic('LIGHT');
    $('#lang-dialog')?.showModal();
  });

  $('#btn-open-log')?.addEventListener('click', () => {
    haptic('LIGHT');
    renderBleLogs();
    $('#ble-log-dialog')?.showModal();
  });

  $('#btn-open-support')?.addEventListener('click', () => {
    haptic('LIGHT');
    openSupportDialog();
  });

  support.addEventListener('change', () => {
    updateSupportPill();
    syncNativeAds();
    if ($('#support-dialog')?.open) renderSupportDialog();
  });
  support.addEventListener('donated', () => {
    updateSupportPill();
    syncNativeAds();
    showToast(t('supportDoneToast'));
    openSupportDialog();
  });
  support.init().then(() => syncNativeAds());

  $('#btn-ble-connect')?.addEventListener('click', () => handleBleConnect(false));
  $('#btn-ble-scan-all')?.addEventListener('click', () => {
    closeTopLayer($('#ble-log-dialog'));
    handleBleConnect(true);
  });
  $('#btn-ble-copy-log')?.addEventListener('click', async () => {
    haptic('LIGHT');
    const text = ble.logs.map((l) => `[${l.ts}] ${l.direction.toUpperCase()} ${l.label}${l.hex ? ` :: ${l.hex}` : ''}`).join('\n');
    try {
      await navigator.clipboard.writeText(text || t('noLogsYet'));
      showToast(t('toastCopied'));
    } catch {
      showToast('Clipboard unavailable');
    }
  });
  $('#btn-ble-rescan')?.addEventListener('click', () => openNativeBleScanner(false));
  $('#btn-ble-scan-all-native')?.addEventListener('click', () => openNativeBleScanner(true));

  ble.addEventListener('log', renderBleLogs);

  ble.addEventListener('device-changed', (e) => {
    state.device = e.detail;
    state.activeSubtab = 'soother';
    state.mobileTab = 'home';
    persistState();
    applyTranslations();
  });

  ble.addEventListener('status', (e) => {
    const { connected, native, device, bleName } = e.detail;
    state.connected = connected;
    state.nativeBle = Boolean(native);
    state.bleName = bleName || '';
    if (!connected) {
      state.firmwareVersion = '';
      state.batteryMv = null;
    }
    if (device) {
      state.device = device;
    }
    applyTranslations();
  });

  ble.addEventListener('device-info', (e) => {
    if (e.detail.version) state.firmwareVersion = e.detail.version;
    if (typeof e.detail.batteryMv === 'number') state.batteryMv = e.detail.batteryMv;
    updateTopbarStatus();
  });

  ble.addEventListener('magic-response', (e) => {
    const inner = e.detail;
    if (!inner?.length) return;
    if (inner[0] === 2) {
      const parsed = parseLumaGlobalState(inner.slice(1));
      if (parsed) {
        state.audioOn = parsed.musicOn;
        state.volume = parsed.volume;
        state.durationId = parsed.durationId;
        state.lightOn = parsed.lightOn;
        state.brightness = parsed.brightness;
        state.lightColorId = parsed.lightColorId;
        state.napActive = parsed.napTimeOn;
        if (!parsed.napTimeOn) state.napEndsAt = 0;
        renderDeviceStage();
        renderControls();
      }
    } else if (inner[0] === 122 && inner.length >= 3) {
      // REQUEST_CLOCK_SETTINGS response (low/high nibbles packed)
      const b0 = inner[1];
      const b1 = inner[2];
      state.clockDisplayOn = Boolean((b0 >> 4) & 0x0f);
      state.clockBrightness = Math.min(9, b1 & 0x0f);
      state.clock24h = Boolean((b1 >> 4) & 0x0f);
      persistState();
      renderDeviceStage();
      if (state.activeSubtab === 'clock') renderControls();
    }
  });

  initDialogLightDismissFallback();
  initPwaSupport();
  applyTranslations();

  setInterval(() => {
    if (state.napActive && state.napEndsAt) {
      if (Date.now() >= state.napEndsAt) {
        state.napActive = false;
        state.napEndsAt = 0;
        persistState();
        renderDeviceStage();
        if (state.activeSubtab === 'schedule') renderControls();
      } else {
        const txt = formatNapRemaining();
        const badge = $('#lbl-nap-badge');
        if (badge && txt) badge.textContent = txt;
        updateStageLiveStatusText();
      }
    }
  }, 1000);

  setInterval(() => {
    if (state.device.panelType === 'lumalou' && state.clockDisplayOn) {
      renderDeviceStage();
    }
  }, 30000);
}

init();
