/**
 * Clean, self-authored device capability catalog (zero copied APK files).
 * Contains only BLE service UUIDs, protocol types, and UI capability flags for interoperability.
 */

export const DEVICE_CATALOG = [
  {
    code: 'gld09',
    name: { nl: 'Lumalou Slaaptrainer', en: 'Lumalou Sleep Trainer' },
    category: 'magic',
    protocol: 'magic-bullet',
    serviceUuid: '4cea0001-c678-4202-b5d3-712dbb5e5b14',
    apn: '1102184718',
    summary: {
      nl: 'Bedtijdroutine, sterrenbeloning, slaaptrainer & wolk-nachtlampje',
      en: 'Bedtime routine, star rewards, sleep trainer & cloud nightlight',
    },
    panelType: 'lumalou',
  },
  {
    code: 'gmn58',
    name: { nl: 'Sleepytime Konijn', en: 'Sleepytime Bunny' },
    category: 'magic',
    protocol: 'magic-bullet',
    serviceUuid: '4cea0001-c678-4202-b5d3-712dbb5e5b14',
    apn: '1102237336',
    summary: {
      nl: 'Slaaptrainer met lichtkleuren, muziek & dutjestimer',
      en: 'Sleep trainer with warm light colors, music & nap timer',
    },
    panelType: 'bunny',
  },
  {
    code: 'ghp38',
    name: { nl: 'Deluxe Soother (Whisper)', en: 'Deluxe Soother (Whisper)' },
    category: 'magic',
    protocol: 'magic-wand',
    serviceUuid: 'add60001-50dc-4344-98b2-f171d65cd5bd',
    apn: '1102107917',
    summary: {
      nl: 'Huil- & bewegingssensor, kalmeringsrespons, nacht- & vloerlamp',
      en: 'Cry & motion soothing response, check light, floor light & vibration',
    },
    panelType: 'whisper',
  },
  {
    code: 'dyw47',
    name: { nl: 'Sterrenprojectie Lamp Soother', en: 'Light & Sound Lamp Soother' },
    category: 'soother',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d55',
    summary: {
      nl: 'Sterren- & dierenprojectie, nachtlampje & muziek',
      en: 'Star & animal projection, nightlight & soothing sounds',
    },
    panelType: 'classic',
    features: { projector: true, nightlight: true },
  },
  {
    code: 'fhc95',
    name: { nl: 'Deluxe Zeepaardje Soother', en: 'Deluxe Seahorse Soother' },
    category: 'soother',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d57',
    summary: {
      nl: 'LED-projectie, geluiden, volume & slaaptimer',
      en: 'LED projection, sounds, volume & sleep timer',
    },
    panelType: 'classic',
    features: { projector: true },
  },
  {
    code: 'dpv70',
    name: { nl: 'Wieg (Bassinet)', en: 'Soothing Motions Bassinet' },
    category: 'sleeper',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d58',
    summary: {
      nl: 'Projector, nachtlampje, vibratie & muziek',
      en: 'Projector, nightlight, vibration & soothing sounds',
    },
    panelType: 'classic',
    features: { projector: true, nightlight: true, vibe: true },
  },
  {
    code: 'cbv76',
    name: { nl: 'Babyschommel', en: '2-in-1 Cradle Swing' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4a',
    summary: {
      nl: '6 schommelsnelheden, mobiel, muziek & volume',
      en: '6 swing speeds, mobile accessory, music & volume',
    },
    panelType: 'classic',
    features: { swing: true, mobile: true },
  },
  {
    code: 'flg83',
    name: { nl: 'Cradle Swing Deluxe', en: 'Cradle Swing Deluxe' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d5a',
    summary: {
      nl: 'Schommelsnelheid, mobiel & audio',
      en: 'Swing speed, motorized mobile & audio',
    },
    panelType: 'classic',
    features: { swing: true, mobile: true },
  },
  {
    code: 'ffh99',
    name: { nl: 'Revolve Swing', en: 'Revolve Swing' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d59',
    summary: {
      nl: 'Bewegingssnelheid, mobielmodus & muziek',
      en: 'Motion speed, mobile mode & soothing sounds',
    },
    panelType: 'classic',
    features: { swing: true, mobile: true },
  },
  {
    code: 'gdd39',
    name: { nl: 'Glider', en: 'Soothing Glider' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d5c',
    summary: {
      nl: 'Glijdende beweging, snelheid & muziek',
      en: 'Gliding motion speed, audio mode & volume',
    },
    panelType: 'classic',
    features: { swing: true },
  },
  {
    code: 'cdm85',
    name: { nl: '2-in-1 Projectiemobiel', en: '2-in-1 Projection Mobile' },
    category: 'mobile',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4b',
    summary: {
      nl: 'Projector & mobiel, nachtlampje, geluidssensor & muziek',
      en: 'Projector & mobile, nightlight, sound sensor & music',
    },
    panelType: 'classic',
    features: { mobile: true, nightlight: true, mic: true },
  },
  {
    code: 'dfp73',
    name: { nl: 'Moonlights Projectiemobiel', en: 'Moonlights Projection Mobile' },
    category: 'mobile',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d52',
    summary: {
      nl: 'Maanlicht-projector, mobiel, nachtlampje & geluidssensor',
      en: 'Moonlight projector, mobile motion, nightlight & sound sensor',
    },
    panelType: 'classic',
    features: { mobile: true, nightlight: true, mic: true },
  },
  {
    code: 'dpv51',
    name: { nl: 'Deluxe Auto Sleeper', en: 'Deluxe Auto Sleeper' },
    category: 'sleeper',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d53',
    summary: {
      nl: 'Wiegen, vibratie, projector & muziek',
      en: 'Rocking motion, vibration, projector & music',
    },
    panelType: 'classic',
    features: { swing: true, vibe: true, projector: true },
  },
  {
    code: 'cmp94',
    name: { nl: 'Auto Sleeper', en: 'Auto Sleeper' },
    category: 'sleeper',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d51',
    summary: {
      nl: 'Automatisch wiegen, vibratie & muziek',
      en: 'Automated rocking motion, vibration & soothing sounds',
    },
    panelType: 'classic',
    features: { swing: true, vibe: true },
  },
  {
    code: 'dkd85',
    name: { nl: 'Swing Baby', en: 'Baby Swing' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4e',
    summary: {
      nl: 'Babyschommel met 6 snelheden, geluiden & mobiel',
      en: 'Baby swing with 6 speeds, sounds & overhead mobile',
    },
    panelType: 'classic',
    features: { swing: true, mobile: true },
  },
  {
    code: 'cmk04',
    name: { nl: 'Muziekmobiel', en: 'Musical Mobile' },
    category: 'mobile',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4c',
    summary: {
      nl: 'Muziekmobiel met projector, nachtlampje & microfoon',
      en: 'Musical mobile with projector, nightlight & microphone',
    },
    panelType: 'classic',
    features: { mobile: true, nightlight: true, mic: true },
  },
];

export const LUMA_LIGHT_COLORS = [
  { id: 0, key: 'warm_spectrum', hex: '#ff9e44', gradient: 'linear-gradient(135deg, #ff7b54, #ffd56b)', nl: 'Warm spectrum', en: 'Warm spectrum' },
  { id: 1, key: 'red', hex: '#ef5350', nl: 'Rood', en: 'Red' },
  { id: 2, key: 'yellow', hex: '#ffd54f', nl: 'Geel', en: 'Yellow' },
  { id: 3, key: 'orange', hex: '#ff9800', nl: 'Oranje', en: 'Orange' },
  { id: 4, key: 'green', hex: '#66bb6a', nl: 'Groen', en: 'Green' },
  { id: 5, key: 'blue', hex: '#42a5f5', nl: 'Blauw', en: 'Blue' },
  { id: 6, key: 'purple', hex: '#ab47bc', nl: 'Paars', en: 'Purple' },
  { id: 7, key: 'night_light', hex: '#fff3c4', nl: 'Nachtlamp', en: 'Night light' },
  { id: 8, key: 'cool_spectrum', hex: '#4dd0e1', gradient: 'linear-gradient(135deg, #42a5f5, #80deea, #9575cd)', nl: 'Koel spectrum', en: 'Cool spectrum' },
  { id: 9, key: 'rainbow', hex: '#f06292', gradient: 'linear-gradient(135deg, #ef5350, #ffd54f, #66bb6a, #42a5f5, #ab47bc)', nl: 'Regenboog', en: 'Rainbow' },
];

export const LUMA_AUDIO_MODES = [
  { id: 0, nl: 'Ready, Settle, Sleep', en: 'Ready, Settle, Sleep' },
  { id: 1, nl: 'Eigen afspeellijst', en: 'Custom playlist' },
  { id: 2, nl: 'Roze ruis', en: 'Pink noise' },
  { id: 3, nl: 'Oceaan', en: 'Ocean' },
  { id: 4, nl: 'Regen', en: 'Rain' },
  { id: 5, nl: 'Bruine ruis', en: 'Brown noise' },
  { id: 6, nl: 'Natuur', en: 'Nature' },
  { id: 7, nl: 'Snelweg (white noise)', en: 'Highway' },
];

export const LUMA_TASKS = [
  { id: 1, icon: '👕', nl: 'Pyjama aan', en: 'Put on pajamas' },
  { id: 2, icon: '🛁', nl: 'Wassen / in bad', en: 'Bath / wash up' },
  { id: 3, icon: '🪥', nl: 'Tanden poetsen', en: 'Brush teeth' },
  { id: 4, icon: '🚽', nl: 'Naar het toilet', en: 'Use the toilet' },
  { id: 5, icon: '🎒', nl: 'Tas klaarzetten', en: 'Pack backpack' },
  { id: 6, icon: '🥣', nl: 'Eten / drinken', en: 'Snack / drink' },
  { id: 7, icon: '📖', nl: 'Verhaaltje lezen', en: 'Read a book' },
  { id: 8, icon: '🧸', nl: 'Speelgoed opruimen', en: 'Clean up toys' },
];

export const DURATION_OPTIONS = [
  { id: 0, mins: 15, nl: '15 min', en: '15 min' },
  { id: 1, mins: 30, nl: '30 min', en: '30 min' },
  { id: 2, mins: 60, nl: '60 min', en: '60 min' },
  { id: 3, mins: 90, nl: '90 min', en: '90 min' },
  { id: 4, mins: 120, nl: '120 min', en: '120 min' },
  { id: 5, mins: 0, nl: 'Continu', en: 'Continuous' },
];

export const LIGHT_DURATION_OPTIONS = [
  { id: 0, nl: '15 min', en: '15 min' },
  { id: 1, nl: '30 min', en: '30 min' },
  { id: 2, nl: '60 min', en: '60 min' },
  { id: 3, nl: '90 min', en: '90 min' },
  { id: 4, nl: 'Continu', en: 'Continuous' },
];

export const ALARM_OFFSET_OPTIONS = [
  { id: 9, nl: 'Uit', en: 'Off' },
  { id: 0, nl: 'Direct (0 min)', en: 'At wake time (0m)' },
  { id: 1, nl: 'Na 15 min', en: 'After 15 min' },
  { id: 2, nl: 'Na 30 min', en: 'After 30 min' },
  { id: 3, nl: 'Na 45 min', en: 'After 45 min' },
  { id: 4, nl: 'Na 60 min', en: 'After 60 min' },
  { id: 5, nl: 'Na 75 min', en: 'After 75 min' },
  { id: 6, nl: 'Na 90 min', en: 'After 90 min' },
  { id: 7, nl: 'Na 105 min', en: 'After 105 min' },
  { id: 8, nl: 'Na 120 min', en: 'After 120 min' },
];

export const ALARM_SFX_OPTIONS = [
  { id: 0, nl: 'Wekkergeluid 1 (Zacht klokje)', en: 'Alarm tone 1 (Gentle chime)' },
  { id: 1, nl: 'Wekkergeluid 2 (Vogels)', en: 'Alarm tone 2 (Morning birds)' },
  { id: 2, nl: 'Wekkergeluid 3 (Melodie)', en: 'Alarm tone 3 (Melody)' },
  { id: 3, nl: 'Wekkergeluid 4 (Vrolijk)', en: 'Alarm tone 4 (Cheerful)' },
  { id: 4, nl: 'Wekkergeluid 5 (Wekker)', en: 'Alarm tone 5 (Classic)' },
];

export const NAP_DURATION_OPTIONS = [
  { id: 1, mins: 15, nl: '15 min', en: '15 min' },
  { id: 2, mins: 30, nl: '30 min', en: '30 min' },
  { id: 3, mins: 45, nl: '45 min', en: '45 min' },
  { id: 4, mins: 60, nl: '60 min', en: '60 min' },
  { id: 5, mins: 75, nl: '75 min', en: '75 min' },
  { id: 6, mins: 90, nl: '90 min', en: '90 min' },
  { id: 7, mins: 105, nl: '105 min', en: '105 min' },
  { id: 8, mins: 120, nl: '120 min', en: '120 min' },
  { id: 9, mins: 150, nl: '150 min', en: '150 min' },
  { id: 10, mins: 180, nl: '180 min', en: '180 min' },
];

export const WEEKDAYS = [
  { idx: 0, cmd: 90, shortNl: 'Zo', shortEn: 'Sun', nl: 'Zondag', en: 'Sunday' },
  { idx: 1, cmd: 92, shortNl: 'Ma', shortEn: 'Mon', nl: 'Maandag', en: 'Monday' },
  { idx: 2, cmd: 94, shortNl: 'Di', shortEn: 'Tue', nl: 'Dinsdag', en: 'Tuesday' },
  { idx: 3, cmd: 96, shortNl: 'Wo', shortEn: 'Wed', nl: 'Woensdag', en: 'Wednesday' },
  { idx: 4, cmd: 98, shortNl: 'Do', shortEn: 'Thu', nl: 'Donderdag', en: 'Thursday' },
  { idx: 5, cmd: 100, shortNl: 'Vr', shortEn: 'Fri', nl: 'Vrijdag', en: 'Friday' },
  { idx: 6, cmd: 102, shortNl: 'Za', shortEn: 'Sat', nl: 'Zaterdag', en: 'Saturday' },
];

export const LUMA_BUILTIN_SONGS = [
  { id: 1, title: 'Track 1 · Sleep Baby Sleep' },
  { id: 2, title: 'Track 2 · Hourglass' },
  { id: 3, title: 'Track 3 · Frère Jacques' },
  { id: 4, title: 'Track 4 · How Lovely the Evening' },
  { id: 5, title: 'Track 5 · Tárrega Lágrima' },
  { id: 6, title: 'Track 6 · What’s the Matter Dear' },
  { id: 7, title: 'Track 7 · Suo Gân' },
  { id: 8, title: 'Track 8 · Watercolor Dreams' },
  { id: 9, title: 'Track 9 · Dance of the Jellyfish' },
  { id: 10, title: 'Track 10 · Inside the Bubble' },
  { id: 11, title: 'Track 11 · Paper Kites' },
  { id: 12, title: 'Track 12 · Crickets in Space' },
  { id: 13, title: 'Pink Noise' },
  { id: 14, title: 'Ocean' },
  { id: 15, title: 'Rain' },
  { id: 16, title: 'Brown Noise' },
  { id: 17, title: 'Nature' },
  { id: 18, title: 'Highway' },
];
