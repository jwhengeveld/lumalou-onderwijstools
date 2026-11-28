/**
 * Official Fisher-Price Smart Connect Device Catalog & Audio Library
 * Extracted directly from com.fisher_price.android v8.6.4 (productSpecification.json & res/raw/*.mp3)
 */

export const DEVICE_CATALOG = [
  {
    code: 'gld09',
    name: { nl: 'Lumalou Slaaptrainer', en: 'Lumalou Better Bedtime' },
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
    name: { nl: 'Sleepytime Konijn', en: 'Ready, Settle, Sleep Bunny' },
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
    name: { nl: 'Sterrenprojectie Lamp Soother', en: 'Deluxe Light & Sound Lamp Soother' },
    category: 'soother',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d55',
    summary: {
      nl: 'Sterren- & dierenprojectie, eigen kleurvolgorde, slaapfasen & muziek',
      en: 'Star & animal projection, custom color sequence, sleep stages & sound',
    },
    panelType: 'classic',
  },
  {
    code: 'fhc95',
    name: { nl: 'Deluxe Zeepaardje Soother', en: 'Deluxe Seahorse Soother' },
    category: 'soother',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d57',
    summary: {
      nl: 'LED-projectie, 15-nummers afspeellijst, volume & slaaptimer',
      en: 'LED projection, 15-song custom playlist, volume & sleep timer',
    },
    panelType: 'classic',
  },
  {
    code: 'dpv70',
    name: { nl: 'Smart Connect Wieg (Bassinet)', en: 'Soothing Motions Bassinet' },
    category: 'sleeper',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d58',
    summary: {
      nl: 'Projector, nachtlampje, vibratie, muziek & aparte timers',
      en: 'Projector, nightlight, vibration, soothing sounds & individual timers',
    },
    panelType: 'classic',
  },
  {
    code: 'cbv76',
    name: { nl: 'Smart Connect Babyschommel', en: '2-in-1 Cradle ’n Swing' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4a',
    summary: {
      nl: '6 schommelsnelheden, mobiel, muziek, volume & bewegings-/geluidstimer',
      en: '6 swing speeds, mobile accessory, music, volume & motion/sound timers',
    },
    panelType: 'classic',
  },
  {
    code: 'flg83',
    name: { nl: 'Cradle Swing Deluxe', en: 'Cradle ’n Swing Deluxe' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d5a',
    summary: {
      nl: 'Schommelsnelheid, mobiel, audio & soft-power stand',
      en: 'Swing speed, motorized mobile, audio & soft-power control',
    },
    panelType: 'classic',
  },
  {
    code: 'ffh99',
    name: { nl: 'Revolve Swing', en: 'Revolve Swing' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d59',
    summary: {
      nl: 'Bewegingssnelheid, mobielmodus, muziek & timers',
      en: 'Motion speed, mobile mode, soothing sounds & timers',
    },
    panelType: 'classic',
  },
  {
    code: 'gdd39',
    name: { nl: 'Smart Connect Glider', en: 'Soothing Savanna Glider' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d5c',
    summary: {
      nl: 'Glijdende beweging, snelheid, muziek & timer',
      en: 'Gliding motion speed, audio mode, volume & timers',
    },
    panelType: 'classic',
  },
  {
    code: 'cdm85',
    name: { nl: '2-in-1 Projectiemobiel', en: '2-in-1 Projection Mobile' },
    category: 'mobile',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4b',
    summary: {
      nl: 'Projector & mobiel, nachtlampje, geluidssensor & muziek',
      en: 'Projector & mobile, nightlight, sound sensor microphone & music',
    },
    panelType: 'classic',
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
  },
  {
    code: 'dpv51',
    name: { nl: 'Deluxe Auto Rock ’n Play', en: 'Deluxe Auto Rock ’n Play Sleeper' },
    category: 'sleeper',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d53',
    summary: {
      nl: 'Wiegen, vibratie, projector, muziek & slaaptimers',
      en: 'Rocking motion, vibration, projector, music & sleep timers',
    },
    panelType: 'classic',
  },
  {
    code: 'cmp94',
    name: { nl: 'Auto Rock ’n Play Sleeper', en: 'Auto Rock ’n Play Sleeper' },
    category: 'sleeper',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d51',
    summary: {
      nl: 'Automatisch wiegen, vibratie, muziek & timers',
      en: 'Automated rocking motion, vibration, soothing sounds & timers',
    },
    panelType: 'classic',
  },
  {
    code: 'dkd85',
    name: { nl: 'Swing Baby', en: 'Sweet Snugapuppy Swing' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4e',
    summary: {
      nl: 'Babyschommel met 6 snelheden, geluiden & mobiel',
      en: 'Baby swing with 6 speeds, sounds & overhead mobile',
    },
    panelType: 'classic',
  },
  {
    code: 'cmk04',
    name: { nl: 'Mobile Baby', en: 'Smart Connect Mobile' },
    category: 'mobile',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4c',
    summary: {
      nl: 'Muziekmobiel met projector, nachtlampje & microfoon',
      en: 'Musical mobile with projector, nightlight & microphone',
    },
    panelType: 'classic',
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

export const OFFICIAL_AUDIO_TRACKS = [
  // Classical (6)
  { id: 'cl01', file: 'audio/cl01_bach_jesu.mp3', category: 'classical', title: 'Bach — Jesu, Joy of Man’s Desiring' },
  { id: 'cl02', file: 'audio/cl02_mozart_sonata_in_a.mp3', category: 'classical', title: 'Mozart — Sonata in A' },
  { id: 'cl03', file: 'audio/cl03_chopin_nocturne.mp3', category: 'classical', title: 'Chopin — Nocturne' },
  { id: 'cl04', file: 'audio/cl04_mendelssohn_spring.mp3', category: 'classical', title: 'Mendelssohn — Spring Song' },
  { id: 'cl05', file: 'audio/cl05_pachelbel_cannon_d.mp3', category: 'classical', title: 'Pachelbel — Canon in D' },
  { id: 'cl06', file: 'audio/cl06_brahms.mp3', category: 'classical', title: 'Brahms — Lullaby' },
  // Lullabies (11)
  { id: 'lu01', file: 'audio/lu01_hush_lil_baby.mp3', category: 'lullaby', title: 'Hush Little Baby' },
  { id: 'lu02', file: 'audio/lu02_bear_mountain_logic.mp3', category: 'lullaby', title: 'Bear Mountain Logic' },
  { id: 'lu03', file: 'audio/lu03_pop_goes_the_weasel.mp3', category: 'lullaby', title: 'Pop Goes the Weasel' },
  { id: 'lu04', file: 'audio/lu04_rock_a_bye_baby.mp3', category: 'lullaby', title: 'Rock-a-Bye Baby' },
  { id: 'lu05', file: 'audio/lu05_hey_diddle_diddle.mp3', category: 'lullaby', title: 'Hey Diddle Diddle' },
  { id: 'lu06', file: 'audio/lu06_frere_jacques.mp3', category: 'lullaby', title: 'Frère Jacques' },
  { id: 'lu07', file: 'audio/lu07_row_row_your_boat.mp3', category: 'lullaby', title: 'Row, Row, Row Your Boat' },
  { id: 'lu08', file: 'audio/lu08_man_on_the_flying_trapeeze.mp3', category: 'lullaby', title: 'Man on the Flying Trapeze' },
  { id: 'lu09', file: 'audio/lu09_london_bridges.mp3', category: 'lullaby', title: 'London Bridge' },
  { id: 'lu10', file: 'audio/lu10_skip_to_my_lou.mp3', category: 'lullaby', title: 'Skip to My Lou' },
  { id: 'lu11', file: 'audio/lu11_mary_had_a_little_lamb.mp3', category: 'lullaby', title: 'Mary Had a Little Lamb' },
  // Fisher-Price Originals (12)
  { id: 'fp01', file: 'audio/fp01_napping_on_leaves.mp3', category: 'originals', title: 'Napping on Leaves' },
  { id: 'fp02', file: 'audio/fp02_springtime_repose.mp3', category: 'originals', title: 'Springtime Repose' },
  { id: 'fp03', file: 'audio/fp03_remember_the_little_things.mp3', category: 'originals', title: 'Remember the Little Things' },
  { id: 'fp04', file: 'audio/fp04_and_then_i_slept.mp3', category: 'originals', title: 'And Then I Slept' },
  { id: 'fp05', file: 'audio/fp05_the_things_tomorrow_brings.mp3', category: 'originals', title: 'The Things Tomorrow Brings' },
  { id: 'fp06', file: 'audio/fp06_lazy_sunbeams_in_the_afternoon.mp3', category: 'originals', title: 'Lazy Sunbeams in the Afternoon' },
  { id: 'fp07', file: 'audio/fp07_winter_walks.mp3', category: 'originals', title: 'Winter Walks' },
  { id: 'fp08', file: 'audio/fp08_the_pleiades.mp3', category: 'originals', title: 'The Pleiades' },
  { id: 'fp09', file: 'audio/fp09_rain_on_the_window_pane.mp3', category: 'originals', title: 'Rain on the Window Pane' },
  { id: 'fp10', file: 'audio/fp10_sunshine.mp3', category: 'originals', title: 'Sunshine' },
  { id: 'fp11', file: 'audio/fp11_snowflakes.mp3', category: 'originals', title: 'Snowflakes' },
  { id: 'fp12', file: 'audio/fp12_grandfathers_rocking_chair.mp3', category: 'originals', title: 'Grandfather’s Rocking Chair' },
];
