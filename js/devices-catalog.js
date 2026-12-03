/**
 * Clean, self-authored 20-language device & option catalog for LumaLink v3.0
 * Covers every global market where Lumalou (GLD09) and compatible devices were sold.
 * Includes hidden standalone 1-minute timers supported by Lumalou firmware.
 */

export const DEVICE_CATALOG = [
  {
    code: 'gld09',
    name: {
      nl: 'Lumalou Slaaptrainer', en: 'Lumalou Sleep Trainer', de: 'Lumalou Schlaftrainer', fr: 'Lumalou Veilleuse',
      es: 'Lumalou Entrenador', it: 'Lumalou Sleep Trainer', pt: 'Lumalou Treinador', pl: 'Lumalou Trener Snu',
      tr: 'Lumalou Uyku Eğitmeni', sv: 'Lumalou Sömntränare', da: 'Lumalou Søvntræner', nb: 'Lumalou Søvntrener',
      fi: 'Lumalou Univalmentaja', cs: 'Lumalou Spánkový trenér', el: 'Lumalou Βοηθός Ύπνου', ru: 'Lumalou Тренер сна',
      zh: 'Lumalou 睡眠训练云朵', 'zh-TW': 'Lumalou 睡眠訓練雲朵', ja: 'Lumalou おやすみクラウド', ko: 'Lumalou 수면 트레이너',
    },
    category: 'magic',
    protocol: 'magic-bullet',
    serviceUuid: '4cea0001-c678-4202-b5d3-712dbb5e5b14',
    apn: '1102184718',
    summary: {
      nl: 'Bedtijdroutine, sterrenbeloning, slaaptrainer & wolk-nachtlampje',
      en: 'Bedtime routine, star rewards, sleep trainer & cloud nightlight',
      de: 'Abendroutine, Sterne-Belohnung, Schlaftrainer & Wolken-Nachtlicht',
      fr: 'Routine du coucher, étoiles récompenses, réveil & veilleuse nuage',
      es: 'Rutina nocturna, estrellas de premio, reloj y luz nube',
      it: 'Routine della nanna, stelle premio, sveglia e luce nuvola',
      pt: 'Rotina noturna, estrelas, treinador de sono e luz nuvem',
      pl: 'Wieczorna rutyna, gwiazdki, trener snu i lampka chmurka',
      tr: 'Uyku rutini, yıldız ödülleri, uyku eğitmeni ve bulut gece lambası',
      sv: 'Kvällsrutin, stjärnbelöning, sömntränare & moln-nattlampa',
      da: 'Aftenrutine, stjernebelønning, søvntræner & sky-natlampe',
      nb: 'Kveldsrutine, stjernebelønning, søvntrener & sky-nattlys',
      fi: 'Iltarutiini, tähtipalkinnot, univalmentaja & pilviyövalo',
      cs: 'Večerní rutina, hvězdičky, spánkový trenér a noční světlo',
      el: 'Βραδινή ρουτίνα, αστέρια, εκπαιδευτής ύπνου & φωτάκι σύννεφο',
      ru: 'Вечерняя рутина, звёзды, тренер сна и ночник-облачко',
      zh: '睡前习惯、星星奖励、睡眠训练与云朵夜灯',
      'zh-TW': '睡前習慣、星星獎勵、睡眠訓練與雲朵夜燈',
      ja: 'おやすみルーティン・ごほうび星・睡眠トレーナー＆クラウドライト',
      ko: '취침 루틴, 별 보상, 수면 트레이너 & 구름 수유등',
    },
    panelType: 'lumalou',
  },
  {
    code: 'gmn58',
    name: {
      nl: 'Sleepytime Konijn', en: 'Sleepytime Bunny', de: 'Schlummer-Hase', fr: 'Lapin Dodo',
      es: 'Conejito Dulces Sueños', it: 'Coniglietto Nanna', pt: 'Coelhinho Soneca', pl: 'Króliczek Usypiacz',
      tr: 'Uykucu Tavşan', sv: 'Sömnig Kanin', da: 'Sovekanin', nb: 'Sovekanin',
      fi: 'Unipupu', cs: 'Ospalý králíček', el: 'Κουνελάκι Ύπνου', ru: 'Сонный зайчик',
      zh: '安睡小兔', 'zh-TW': '安睡小兔', ja: 'おやすみバニー', ko: '꿀잠 토끼',
    },
    category: 'magic',
    protocol: 'magic-bullet',
    serviceUuid: '4cea0001-c678-4202-b5d3-712dbb5e5b14',
    apn: '1102237336',
    summary: {
      nl: 'Slaaptrainer met warme lichtkleuren, muziek & dutjestimer',
      en: 'Sleep trainer with warm light colors, music & nap timer',
      de: 'Schlaftrainer mit warmen Lichtfarben, Musik & Timer',
      fr: 'Veilleuse lapin avec lumières chaudes, musique & minuteur sieste',
      es: 'Entrenador con luces cálidas, música y temporizador de siesta',
      it: 'Luce calda, musica rilassante e timer per il pisolino',
      pt: 'Treinador de sono com luzes quentes, música e timer de soneca',
      pl: 'Trener snu z ciepłym światłem, muzyką i timerem drzemki',
      tr: 'Sıcak ışık renkleri, müzik ve uyku zamanlayıcısı',
      sv: 'Sömntränare med varma färger, musik & vilotimer',
      da: 'Søvntræner med varme lysfarver, musik & lurtimer',
      nb: 'Søvntrener med varme lysfarger, musikk & hviletimer',
      fi: 'Univalmentaja lämpimillä valoilla, musiikilla & ajastimella',
      cs: 'Spánkový trenér s teplým světlem, hudbou a časovačem',
      el: 'Εκπαιδευτής ύπνου με ζεστά φώτα, μουσική & χρονόμετρο',
      ru: 'Тренер сна с тёплой подсветкой, музыкой и таймером',
      zh: '暖光夜灯、舒缓音乐与午睡计时',
      'zh-TW': '暖光夜燈、舒緩音樂與午睡計時',
      ja: '暖色ライト・音楽・お昼寝タイマー付き',
      ko: '따뜻한 조명, 음악 & 낮잠 타이머',
    },
    panelType: 'bunny',
  },
  {
    code: 'ghp38',
    name: {
      nl: 'Deluxe Soother (Whisper)', en: 'Deluxe Soother (Whisper)', de: 'Deluxe Einschlafhilfe (Whisper)', fr: 'Veilleuse Deluxe (Whisper)',
      es: 'Relajante Deluxe (Whisper)', it: 'Luce Notturna Deluxe (Whisper)', pt: 'Calmante Deluxe (Whisper)', pl: 'Uspokajacz Deluxe (Whisper)',
      tr: 'Deluxe Sakinleştirici (Whisper)', sv: 'Deluxe Lugnare (Whisper)', da: 'Deluxe Beroliger (Whisper)', nb: 'Deluxe Beroliger (Whisper)',
      fi: 'Deluxe Rauhoittaja (Whisper)', cs: 'Deluxe Uspávač (Whisper)', el: 'Deluxe Ηρεμιστικό (Whisper)', ru: 'Deluxe Ночник (Whisper)',
      zh: '豪华安抚器 (Whisper)', 'zh-TW': '豪華安撫器 (Whisper)', ja: 'デラックススーザー (Whisper)', ko: '디럭스 수더 (Whisper)',
    },
    category: 'magic',
    protocol: 'magic-wand',
    serviceUuid: 'add60001-50dc-4344-98b2-f171d65cd5bd',
    apn: '1102107917',
    summary: {
      nl: 'Huil- & bewegingssensor, kalmeringsrespons, nacht- & vloerlamp',
      en: 'Cry & motion soothing response, check light, floor light & vibration',
      de: 'Schrei- & Bewegungssensor, Kontrolllicht, Bodenlicht & Vibration',
      fr: 'Capteur pleurs & mouvement, lumière de contrôle & vibration',
      es: 'Sensor de llanto y movimiento, luz de control y vibración',
      it: 'Sensore pianto e movimento, luce di controllo e vibrazione',
      pt: 'Sensor de choro e movimento, luz de controle e vibração',
      pl: 'Czujnik płaczu i ruchu, lampka kontrolna i wibracje',
      tr: 'Ağlama ve hareket sensörü, kontrol ışığı ve titreşim',
      sv: 'Gråt- & rörelsesensor, kontrollampa & vibration',
      da: 'Gråd- & bevægelsessensor, kontrollys & vibration',
      nb: 'Gråt- & bevegelsessensor, kontrollys & vibrasjon',
      fi: 'Itku- ja liikesensori, tarkistusvalo & värinä',
      cs: 'Senzor pláče a pohybu, kontrolní světlo a vibrace',
      el: 'Αισθητήρας κλάματος & κίνησης, φως ελέγχου & δόνηση',
      ru: 'Датчик плача и движения, контрольный свет и вибрация',
      zh: '哭声与动作感应、安抚灯与振动',
      'zh-TW': '哭聲與動作感應、安撫燈與震動',
      ja: '泣き声＆動きセンサー・確認ライト＆バイブ',
      ko: '울음·움직임 센서, 확인등 & 진동',
    },
    panelType: 'whisper',
  },
  {
    code: 'dyw47',
    name: { nl: 'Sterrenprojectie Lamp', en: 'Star Projection Lamp', de: 'Sternenprojektor-Lampe', fr: 'Lampe Projecteur Étoiles', es: 'Lámpara Proyectora', it: 'Lampada Proiettore', pt: 'Luminária Projetora', pl: 'Lampka Projektor', tr: 'Yıldız Projektör Lamba', zh: '星空投影灯', ja: 'スタープロジェクター', ko: '별빛 프로젝터 램프' },
    category: 'soother',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d55',
    summary: { nl: 'Sterren- & dierenprojectie, nachtlampje & muziek', en: 'Star & animal projection, nightlight & soothing sounds' },
    panelType: 'classic',
    features: { projector: true, nightlight: true },
  },
  {
    code: 'fhc95',
    name: { nl: 'Deluxe Zeepaardje', en: 'Deluxe Seahorse', de: 'Deluxe Seepferdchen', fr: 'Hippocampe Deluxe', es: 'Caballito de Mar Deluxe', it: 'Cavalluccio Marino Deluxe', pt: 'Cavalo-Marinho Deluxe', pl: 'Konik Morski Deluxe', tr: 'Deluxe Denizatı', zh: '豪华安抚海马', ja: 'デラックスシーホース', ko: '디럭스 해마' },
    category: 'soother',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d57',
    summary: { nl: 'LED-projectie, geluiden & volume', en: 'LED projection, soothing sounds & volume' },
    panelType: 'classic',
    features: { projector: true },
  },
  {
    code: 'dpv70',
    name: { nl: 'Wieg (Bassinet)', en: 'Soothing Bassinet', de: 'Wiege (Bassinet)', fr: 'Berceau Apaisant', es: 'Cuna Relajante', it: 'Culla Rilassante', pt: 'Berço Calmante', pl: 'Kołyska', tr: 'Sakinleştirici Beşik', zh: '安抚摇篮', ja: 'スージングバシネット', ko: '수딩 바시넷' },
    category: 'sleeper',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d58',
    summary: { nl: 'Projector, nachtlampje, vibratie & muziek', en: 'Projector, nightlight, vibration & soothing sounds' },
    panelType: 'classic',
    features: { projector: true, nightlight: true, vibe: true },
  },
  {
    code: 'cbv76',
    name: { nl: 'Babyschommel', en: '2-in-1 Cradle Swing', de: 'Babyschaukel', fr: 'Balancelle Bébé', es: 'Columpio Bebé', it: 'Altalena Neonato', pt: 'Balanço Bebê', pl: 'Huśtawka 2w1', tr: '2’si 1 Arada Salıncak', zh: '二合一婴儿秋千', ja: 'クレードルスイング', ko: '2-in-1 크래들 스윙' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4a',
    summary: { nl: '6 schommelsnelheden, mobiel, muziek & volume', en: '6 swing speeds, mobile accessory, music & volume' },
    panelType: 'classic',
    features: { swing: true, mobile: true },
  },
  {
    code: 'flg83',
    name: { nl: 'Cradle Swing Deluxe', en: 'Cradle Swing Deluxe' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d5a',
    summary: { nl: 'Schommelsnelheid, mobiel & audio', en: 'Swing speed, motorized mobile & audio' },
    panelType: 'classic',
    features: { swing: true, mobile: true },
  },
  {
    code: 'ffh99',
    name: { nl: 'Revolve Swing', en: 'Revolve Swing' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d59',
    summary: { nl: 'Bewegingssnelheid, mobielmodus & muziek', en: 'Motion speed, mobile mode & soothing sounds' },
    panelType: 'classic',
    features: { swing: true, mobile: true },
  },
  {
    code: 'gdd39',
    name: { nl: 'Glider', en: 'Soothing Glider' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d5c',
    summary: { nl: 'Glijdende beweging, snelheid & muziek', en: 'Gliding motion speed, audio mode & volume' },
    panelType: 'classic',
    features: { swing: true },
  },
  {
    code: 'cdm85',
    name: { nl: '2-in-1 Projectiemobiel', en: '2-in-1 Projection Mobile', de: '2-in-1 Projektions-Mobile', fr: 'Mobile Projecteur 2-en-1', es: 'Móvil Proyector 2 en 1', it: 'Giostrina Proiettore 2-in-1' },
    category: 'mobile',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4b',
    summary: { nl: 'Projector & mobiel, nachtlampje & microfoon', en: 'Projector & mobile, nightlight & sound sensor' },
    panelType: 'classic',
    features: { mobile: true, nightlight: true, mic: true },
  },
  {
    code: 'dfp73',
    name: { nl: 'Moonlights Projectiemobiel', en: 'Moonlights Projection Mobile' },
    category: 'mobile',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d52',
    summary: { nl: 'Maanlicht-projector, mobiel & geluidssensor', en: 'Moonlight projector, mobile & sound sensor' },
    panelType: 'classic',
    features: { mobile: true, nightlight: true, mic: true },
  },
  {
    code: 'dpv51',
    name: { nl: 'Deluxe Auto Sleeper', en: 'Deluxe Auto Sleeper' },
    category: 'sleeper',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d53',
    summary: { nl: 'Wiegen, vibratie, projector & muziek', en: 'Rocking motion, vibration, projector & music' },
    panelType: 'classic',
    features: { swing: true, vibe: true, projector: true },
  },
  {
    code: 'cmp94',
    name: { nl: 'Auto Sleeper', en: 'Auto Sleeper' },
    category: 'sleeper',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d51',
    summary: { nl: 'Automatisch wiegen, vibratie & muziek', en: 'Automated rocking motion, vibration & sounds' },
    panelType: 'classic',
    features: { swing: true, vibe: true },
  },
  {
    code: 'dkd85',
    name: { nl: 'Swing Baby', en: 'Baby Swing' },
    category: 'swing',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4e',
    summary: { nl: 'Babyschommel met 6 snelheden & mobiel', en: 'Baby swing with 6 speeds & overhead mobile' },
    panelType: 'classic',
    features: { swing: true, mobile: true },
  },
  {
    code: 'cmk04',
    name: { nl: 'Muziekmobiel', en: 'Musical Mobile' },
    category: 'mobile',
    protocol: 'classic',
    serviceUuid: 'e2bcfff0-39b2-a193-c63c-8ef1bb786d4c',
    summary: { nl: 'Muziekmobiel met projector & nachtlampje', en: 'Musical mobile with projector & nightlight' },
    panelType: 'classic',
    features: { mobile: true, nightlight: true, mic: true },
  },
];

export const LUMA_LIGHT_COLORS = [
  { id: 0, hex: '#ff9e44', gradient: 'linear-gradient(135deg, #ff7b54, #ffd56b)', nl: 'Warm spectrum', en: 'Warm spectrum', de: 'Warmes Spektrum', fr: 'Spectre chaud', es: 'Espectro cálido', it: 'Spettro caldo', pt: 'Espectro quente', pl: 'Ciepłe spektrum', tr: 'Sıcak spektrum', sv: 'Varmt spektrum', da: 'Varmt spektrum', nb: 'Varmt spektrum', fi: 'Lämmin spektri', cs: 'Teplé spektrum', el: 'Θερμό φάσμα', ru: 'Тёплый спектр', zh: '暖色渐变', 'zh-TW': '暖色漸變', ja: '暖色グラデ', ko: '따뜻한 스펙트럼' },
  { id: 1, hex: '#ef5350', nl: 'Rood', en: 'Red', de: 'Rot', fr: 'Rouge', es: 'Rojo', it: 'Rosso', pt: 'Vermelho', pl: 'Czerwony', tr: 'Kırmızı', sv: 'Röd', da: 'Rød', nb: 'Rød', fi: 'Punainen', cs: 'Červená', el: 'Κόκκινο', ru: 'Красный', zh: '红色', 'zh-TW': '紅色', ja: '赤', ko: '빨강' },
  { id: 2, hex: '#ffd54f', nl: 'Geel', en: 'Yellow', de: 'Gelb', fr: 'Jaune', es: 'Amarillo', it: 'Giallo', pt: 'Amarelo', pl: 'Żółty', tr: 'Sarı', sv: 'Gul', da: 'Gul', nb: 'Gul', fi: 'Keltainen', cs: 'Žlutá', el: 'Κίτρινο', ru: 'Жёлтый', zh: '黄色', 'zh-TW': '黃色', ja: '黄', ko: '노랑' },
  { id: 3, hex: '#ff9800', nl: 'Oranje', en: 'Orange', de: 'Orange', fr: 'Orange', es: 'Naranja', it: 'Arancione', pt: 'Laranja', pl: 'Pomarańczowy', tr: 'Turuncu', sv: 'Orange', da: 'Orange', nb: 'Oransje', fi: 'Oranssi', cs: 'Oranžová', el: 'Πορτοκαλί', ru: 'Оранжевый', zh: '橙色', 'zh-TW': '橙色', ja: 'オレンジ', ko: '주황' },
  { id: 4, hex: '#66bb6a', nl: 'Groen', en: 'Green', de: 'Grün', fr: 'Vert', es: 'Verde', it: 'Verde', pt: 'Verde', pl: 'Zielony', tr: 'Yeşil', sv: 'Grön', da: 'Grøn', nb: 'Grønn', fi: 'Vihreä', cs: 'Zelená', el: 'Πράσινο', ru: 'Зелёный', zh: '绿色', 'zh-TW': '綠色', ja: '緑', ko: '초록' },
  { id: 5, hex: '#42a5f5', nl: 'Blauw', en: 'Blue', de: 'Blau', fr: 'Bleu', es: 'Azul', it: 'Blu', pt: 'Azul', pl: 'Niebieski', tr: 'Mavi', sv: 'Blå', da: 'Blå', nb: 'Blå', fi: 'Sininen', cs: 'Modrá', el: 'Μπλε', ru: 'Синий', zh: '蓝色', 'zh-TW': '藍色', ja: '青', ko: '파랑' },
  { id: 6, hex: '#ab47bc', nl: 'Paars', en: 'Purple', de: 'Lila', fr: 'Violet', es: 'Morado', it: 'Viola', pt: 'Roxo', pl: 'Fioletowy', tr: 'Mor', sv: 'Lila', da: 'Lilla', nb: 'Lilla', fi: 'Violetti', cs: 'Fialová', el: 'Μωβ', ru: 'Фиолетовый', zh: '紫色', 'zh-TW': '紫色', ja: '紫', ko: '보라' },
  { id: 7, hex: '#fff3c4', nl: 'Nachtlamp', en: 'Night light', de: 'Nachtlicht', fr: 'Veilleuse', es: 'Luz nocturna', it: 'Luce notturna', pt: 'Luz noturna', pl: 'Lampka nocna', tr: 'Gece lambası', sv: 'Nattlampa', da: 'Natlampe', nb: 'Nattlys', fi: 'Yövalo', cs: 'Noční světlo', el: 'Φωτάκι νυκτός', ru: 'Ночник', zh: '暖白夜灯', 'zh-TW': '暖白夜燈', ja: 'ナイトライト', ko: '수유등' },
  { id: 8, hex: '#4dd0e1', gradient: 'linear-gradient(135deg, #42a5f5, #80deea, #9575cd)', nl: 'Koel spectrum', en: 'Cool spectrum', de: 'Kühles Spektrum', fr: 'Spectre froid', es: 'Espectro frío', it: 'Spettro freddo', pt: 'Espectro frio', pl: 'Chłodne spektrum', tr: 'Soğuk spektrum', sv: 'Kallt spektrum', da: 'Koldt spektrum', nb: 'Kaldt spektrum', fi: 'Viileä spektri', cs: 'Chladné spektrum', el: 'Ψυχρό φάσμα', ru: 'Холодный спектр', zh: '冷色渐变', 'zh-TW': '冷色漸變', ja: '寒色グラデ', ko: '시원한 스펙트럼' },
  { id: 9, hex: '#f06292', gradient: 'linear-gradient(135deg, #ef5350, #ffd54f, #66bb6a, #42a5f5, #ab47bc)', nl: 'Regenboog', en: 'Rainbow', de: 'Regenbogen', fr: 'Arc-en-ciel', es: 'Arcoíris', it: 'Arcobaleno', pt: 'Arco-íris', pl: 'Tęcza', tr: 'Gökkuşağı', sv: 'Regnbåge', da: 'Regnbue', nb: 'Regnbue', fi: 'Sateenkaari', cs: 'Duha', el: 'Ουράνιο τόξο', ru: 'Радуга', zh: '彩虹', 'zh-TW': '彩虹', ja: 'レインボー', ko: '무지개' },
];

export const LUMA_AUDIO_MODES = [
  { id: 0, nl: 'Ready, Settle, Sleep', en: 'Ready, Settle, Sleep', de: 'Ready, Settle, Sleep', fr: 'Ready, Settle, Sleep', es: 'Ready, Settle, Sleep', it: 'Ready, Settle, Sleep', pt: 'Ready, Settle, Sleep', pl: 'Ready, Settle, Sleep', tr: 'Ready, Settle, Sleep', sv: 'Ready, Settle, Sleep', da: 'Ready, Settle, Sleep', nb: 'Ready, Settle, Sleep', fi: 'Ready, Settle, Sleep', cs: 'Ready, Settle, Sleep', el: 'Ready, Settle, Sleep', ru: 'Ready, Settle, Sleep', zh: '助眠安睡曲', 'zh-TW': '助眠安睡曲', ja: 'おやすみメロディ', ko: '수면 멜로디' },
  { id: 1, nl: 'Eigen afspeellijst', en: 'Custom playlist', de: 'Eigene Playlist', fr: 'Playlist perso', es: 'Lista propia', it: 'Playlist personale', pt: 'Playlist própria', pl: 'Własna playlista', tr: 'Özel liste', sv: 'Egen spellista', da: 'Egen playliste', nb: 'Egen spilleliste', fi: 'Oma soittolista', cs: 'Vlastní playlist', el: 'Δική μου λίστα', ru: 'Свой плейлист', zh: '自定义列表', 'zh-TW': '自訂清單', ja: 'カスタムリスト', ko: '내 재생목록' },
  { id: 2, nl: 'Roze ruis', en: 'Pink noise', de: 'Rosa Rauschen', fr: 'Bruit rose', es: 'Ruido rosa', it: 'Rumore rosa', pt: 'Ruído rosa', pl: 'Różowy szum', tr: 'Pembe gürültü', sv: 'Rosa brus', da: 'Lyserød støj', nb: 'Rosa støy', fi: 'Vaaleanpunainen kohina', cs: 'Růžový šum', el: 'Ροζ θόρυβος', ru: 'Розовый шум', zh: '粉红噪音', 'zh-TW': '粉紅噪音', ja: 'ピンクノイズ', ko: '핑크 노이즈' },
  { id: 3, nl: 'Oceaan', en: 'Ocean', de: 'Ozean', fr: 'Océan', es: 'Océano', it: 'Oceano', pt: 'Oceano', pl: 'Ocean', tr: 'Okyanus', sv: 'Hav', da: 'Hav', nb: 'Hav', fi: 'Valtameri', cs: 'Oceán', el: 'Ωκεανός', ru: 'Океан', zh: '海浪声', 'zh-TW': '海浪聲', ja: '海・波音', ko: '바다 소리' },
  { id: 4, nl: 'Regen', en: 'Rain', de: 'Regen', fr: 'Pluie', es: 'Lluvia', it: 'Pioggia', pt: 'Chuva', pl: 'Deszcz', tr: 'Yağmur', sv: 'Regn', da: 'Regn', nb: 'Regn', fi: 'Sade', cs: 'Déšť', el: 'Βροχή', ru: 'Дождь', zh: '雨声', 'zh-TW': '雨聲', ja: '雨音', ko: '빗소리' },
  { id: 5, nl: 'Bruine ruis', en: 'Brown noise', de: 'Braunes Rauschen', fr: 'Bruit brun', es: 'Ruido marrón', it: 'Rumore marrone', pt: 'Ruído marrom', pl: 'Brązowy szum', tr: 'Kahverengi gürültü', sv: 'Brunt brus', da: 'Brun støj', nb: 'Brun støy', fi: 'Ruskea kohina', cs: 'Hnědý šum', el: 'Καφέ θόρυβος', ru: 'Коричневый шум', zh: '布朗噪音', 'zh-TW': '布朗噪音', ja: 'ブラウンノイズ', ko: '브라운 노이즈' },
  { id: 6, nl: 'Natuur', en: 'Nature', de: 'Natur', fr: 'Nature', es: 'Naturaleza', it: 'Natura', pt: 'Natureza', pl: 'Natura', tr: 'Doğa', sv: 'Natur', da: 'Natur', nb: 'Natur', fi: 'Luonto', cs: 'Příroda', el: 'Φύση', ru: 'Природа', zh: '自然之声', 'zh-TW': '自然之聲', ja: '自然音', ko: '자연 소리' },
  { id: 7, nl: 'Snelweg', en: 'Highway', de: 'Autobahn', fr: 'Autoroute', es: 'Autopista', it: 'Autostrada', pt: 'Estrada', pl: 'Autostrada', tr: 'Otoyol', sv: 'Motorväg', da: 'Motorvej', nb: 'Motorvei', fi: 'Moottoritie', cs: 'Dálnice', el: 'Αυτοκινητόδρομος', ru: 'Шоссе', zh: '车流白噪', 'zh-TW': '車流白噪', ja: 'ドライブ音', ko: '도로 소음' },
];

export const LUMA_TASKS = [
  { id: 1, icon: '👕', nl: 'Pyjama aan', en: 'Put on pajamas', de: 'Schlafanzug an', fr: 'Mettre le pyjama', es: 'Ponerse el pijama', it: 'Mettere il pigiama', pt: 'Vestir o pijama', pl: 'Założyć piżamę', tr: 'Pijama giy', sv: 'Ta på pyjamas', da: 'Tag nattøj på', nb: 'Ta på pysjamas', fi: 'Pyjama päälle', cs: 'Obléct pyžamo', el: 'Φόρεσε πιτζάμες', ru: 'Надеть пижаму', zh: '穿睡衣', 'zh-TW': '穿睡衣', ja: 'パジャマを着る', ko: '잠옷 입기' },
  { id: 2, icon: '🛁', nl: 'Wassen / in bad', en: 'Bath / wash up', de: 'Baden / waschen', fr: 'Bain / se laver', es: 'Baño / lavarse', it: 'Bagnetto / lavarsi', pt: 'Tomar banho', pl: 'Kąpiel / mycie', tr: 'Banyo yap', sv: 'Bada / tvätta', da: 'Bad / vask', nb: 'Bade / vaske', fi: 'Kylpy / pesu', cs: 'Koupel / mytí', el: 'Μπάνιο', ru: 'Купание', zh: '洗澡洗漱', 'zh-TW': '洗澡洗漱', ja: 'お風呂・手洗い', ko: '목욕 / 씻기' },
  { id: 3, icon: '🪥', nl: 'Tanden poetsen', en: 'Brush teeth', de: 'Zähne putzen', fr: 'Se brosser les dents', es: 'Lavarse los dientes', it: 'Lavare i denti', pt: 'Escovar os dentes', pl: 'Umyć zęby', tr: 'Diş fırçala', sv: 'Borsta tänderna', da: 'Børst tænder', nb: 'Pusse tenner', fi: 'Harjaa hampaat', cs: 'Vyčistit zuby', el: 'Βούρτσισμα δοντιών', ru: 'Почистить зубы', zh: '刷牙', 'zh-TW': '刷牙', ja: '歯みがき', ko: '양치하기' },
  { id: 4, icon: '🚽', nl: 'Naar het toilet', en: 'Use the toilet', de: 'Auf die Toilette', fr: 'Aller aux toilettes', es: 'Ir al baño', it: 'Andare in bagno', pt: 'Ir ao banheiro', pl: 'Skorzystać z toalety', tr: 'Tuvalete git', sv: 'Gå på toaletten', da: 'Gå på toilettet', nb: 'Gå på do', fi: 'Käy vessassa', cs: 'Jít na toaletu', el: 'Τουαλέτα', ru: 'Сходить в туалет', zh: '上厕所', 'zh-TW': '上廁所', ja: 'トイレに行く', ko: '화장실 가기' },
  { id: 5, icon: '🎒', nl: 'Tas klaarzetten', en: 'Pack backpack', de: 'Rucksack packen', fr: 'Préparer le sac', es: 'Preparar mochila', it: 'Preparare lo zaino', pt: 'Arrumar mochila', pl: 'Spakować plecak', tr: 'Çantayı hazırla', sv: 'Packa väskan', da: 'Pak tasken', nb: 'Pakke sekken', fi: 'Pakkaa reppu', cs: 'Připravit batoh', el: 'Ετοίμασε τσάντα', ru: 'Собрать рюкзак', zh: '整理书包', 'zh-TW': '整理書包', ja: 'バッグを準備', ko: '가방 챙기기' },
  { id: 6, icon: '🥣', nl: 'Eten / drinken', en: 'Snack / drink', de: 'Essen / trinken', fr: 'Goûter / boire', es: 'Merienda / agua', it: 'Spuntino / bere', pt: 'Lanche / água', pl: 'Przekąska / picie', tr: 'Atıştırmalık / su', sv: 'Kvällsmål / dryck', da: 'Snack / drikke', nb: 'Kveldsmat / drikke', fi: 'Iltapala / juoma', cs: 'Svačina / pití', el: 'Σνακ / νερό', ru: 'Перекус / попить', zh: '点心 / 喝水', 'zh-TW': '點心 / 喝水', ja: 'おやつ・飲み物', ko: '간식 / 물 마시기' },
  { id: 7, icon: '📖', nl: 'Verhaaltje lezen', en: 'Read a book', de: 'Buch vorlesen', fr: 'Lire une histoire', es: 'Leer un cuento', it: 'Leggere un libro', pt: 'Ler uma história', pl: 'Poczytać książkę', tr: 'Kitap oku', sv: 'Läsa saga', da: 'Læs en bog', nb: 'Lese bok', fi: 'Lue satu', cs: 'Číst pohádku', el: 'Παραμύθι', ru: 'Почитать сказку', zh: '读绘本故事', 'zh-TW': '讀繪本故事', ja: '絵本を読む', ko: '책 읽기' },
  { id: 8, icon: '🧸', nl: 'Speelgoed opruimen', en: 'Clean up toys', de: 'Spielzeug aufräumen', fr: 'Ranger les jouets', es: 'Recoger juguetes', it: 'Riordinare i giochi', pt: 'Guardar brinquedos', pl: 'Posprzątać zabawki', tr: 'Oyuncakları topla', sv: 'Städa leksaker', da: 'Ryd legetøj op', nb: 'Rydde leker', fi: 'Siivoa lelut', cs: 'Uklidit hračky', el: 'Μάζεμα παιχνιδιών', ru: 'Убрать игрушки', zh: '收拾玩具', 'zh-TW': '收拾玩具', ja: 'おもちゃを片付ける', ko: '장난감 정리' },
];

const CONT_LABEL = {
  nl: 'Continu', en: 'Continuous', de: 'Dauerhaft', fr: 'Continu', es: 'Continuo', it: 'Continuo',
  pt: 'Contínuo', pl: 'Ciągły', tr: 'Sürekli', sv: 'Kontinuerlig', da: 'Kontinuerlig', nb: 'Kontinuerlig',
  fi: 'Jatkuva', cs: 'Nepřetržitě', el: 'Συνεχόμενα', ru: 'Постоянно', zh: '持续', 'zh-TW': '持續', ja: '連続', ko: '계속',
};

const OFF_LABEL = {
  nl: 'Uit', en: 'Off', de: 'Aus', fr: 'Désactivé', es: 'Apagado', it: 'Spento',
  pt: 'Desligado', pl: 'Wył.', tr: 'Kapalı', sv: 'Av', da: 'Fra', nb: 'Av',
  fi: 'Pois', cs: 'Vyp.', el: 'Κλειστό', ru: 'Выкл', zh: '关', 'zh-TW': '關', ja: 'オフ', ko: '끄기',
};

const AT_WAKE_LABEL = {
  nl: 'Direct (0 min)', en: 'At wake (0m)', de: 'Sofort (0 Min)', fr: 'À l’heure (0m)', es: 'En punto (0m)', it: 'All’ora (0m)',
  pt: 'Na hora (0m)', pl: 'Od razu (0 min)', tr: 'Tam saatte (0 dk)', sv: 'Direkt (0 min)', da: 'Straks (0 min)', nb: 'Med en gang (0m)',
  fi: 'Heti (0 min)', cs: 'Ihned (0 min)', el: 'Αμέσως (0 λ)', ru: 'Сразу (0 мин)', zh: '准时 (0分)', 'zh-TW': '準時 (0分)', ja: '起床時 (0分)', ko: '정각 (0분)',
};

function makeMinLabels(mins) {
  return {
    nl: `${mins} min`, en: `${mins} min`, de: `${mins} Min`, fr: `${mins} min`, es: `${mins} min`, it: `${mins} min`,
    pt: `${mins} min`, pl: `${mins} min`, tr: `${mins} dk`, sv: `${mins} min`, da: `${mins} min`, nb: `${mins} min`,
    fi: `${mins} min`, cs: `${mins} min`, el: `${mins} λ`, ru: `${mins} мин`, zh: `${mins} 分钟`, 'zh-TW': `${mins} 分鐘`, ja: `${mins} 分`, ko: `${mins}분`,
  };
}

function makeAfterMinLabels(mins) {
  return {
    nl: `+${mins} min`, en: `+${mins} min`, de: `+${mins} Min`, fr: `+${mins} min`, es: `+${mins} min`, it: `+${mins} min`,
    pt: `+${mins} min`, pl: `+${mins} min`, tr: `+${mins} dk`, sv: `+${mins} min`, da: `+${mins} min`, nb: `+${mins} min`,
    fi: `+${mins} min`, cs: `+${mins} min`, el: `+${mins} λ`, ru: `+${mins} мин`, zh: `+${mins} 分钟`, 'zh-TW': `+${mins} 分鐘`, ja: `+${mins} 分`, ko: `+${mins}분`,
  };
}

export const DURATION_OPTIONS = [
  { id: 6, ...makeMinLabels(1) },
  { id: 0, ...makeMinLabels(15) },
  { id: 1, ...makeMinLabels(30) },
  { id: 2, ...makeMinLabels(60) },
  { id: 3, ...makeMinLabels(90) },
  { id: 4, ...makeMinLabels(120) },
  { id: 5, ...CONT_LABEL },
];

export const LIGHT_DURATION_OPTIONS = [
  { id: 5, ...makeMinLabels(1) },
  { id: 0, ...makeMinLabels(15) },
  { id: 1, ...makeMinLabels(30) },
  { id: 2, ...makeMinLabels(60) },
  { id: 3, ...makeMinLabels(90) },
  { id: 4, ...CONT_LABEL },
];

export const ALARM_OFFSET_OPTIONS = [
  { id: 9, ...OFF_LABEL },
  { id: 0, ...AT_WAKE_LABEL },
  { id: 10, ...makeAfterMinLabels(1) },
  { id: 1, ...makeAfterMinLabels(15) },
  { id: 2, ...makeAfterMinLabels(30) },
  { id: 3, ...makeAfterMinLabels(45) },
  { id: 4, ...makeAfterMinLabels(60) },
  { id: 5, ...makeAfterMinLabels(75) },
  { id: 6, ...makeAfterMinLabels(90) },
  { id: 7, ...makeAfterMinLabels(105) },
  { id: 8, ...makeAfterMinLabels(120) },
];

export const ALARM_SFX_OPTIONS = [
  { id: 0, nl: 'Toon 1 · Zacht klokje', en: 'Tone 1 · Gentle chime', de: 'Ton 1 · Sanftes Glöckchen', fr: 'Son 1 · Carillon doux', es: 'Tono 1 · Campanilla', it: 'Suono 1 · Campanello', pt: 'Som 1 · Sino suave', pl: 'Ton 1 · Dzwoneczek', tr: 'Ton 1 · Yumuşak zil', sv: 'Ton 1 · Mjuk klocka', da: 'Tone 1 · Blid klokke', nb: 'Tone 1 · Myk klokke', fi: 'Ääni 1 · Pehmeä kello', cs: 'Tón 1 · Jemný zvonek', el: 'Ήχος 1 · Απαλό καμπανάκι', ru: 'Тон 1 · Нежный звон', zh: '铃声 1 · 轻柔风铃', 'zh-TW': '鈴聲 1 · 輕柔風鈴', ja: '音1 · やさしいチャイム', ko: '음 1 · 부드러운 차임' },
  { id: 1, nl: 'Toon 2 · Vogels', en: 'Tone 2 · Morning birds', de: 'Ton 2 · Morgenvögel', fr: 'Son 2 · Oiseaux', es: 'Tono 2 · Pájaros', it: 'Suono 2 · Uccellini', pt: 'Som 2 · Pássaros', pl: 'Ton 2 · Ptaki', tr: 'Ton 2 · Kuşlar', sv: 'Ton 2 · Fåglar', da: 'Tone 2 · Fugle', nb: 'Tone 2 · Fugler', fi: 'Ääni 2 · Linnut', cs: 'Tón 2 · Ptáci', el: 'Ήχος 2 · Πουλιά', ru: 'Тон 2 · Птицы', zh: '铃声 2 · 清晨鸟鸣', 'zh-TW': '鈴聲 2 · 清晨鳥鳴', ja: '音2 · 朝の鳥の声', ko: '음 2 · 아침 새소리' },
  { id: 2, nl: 'Toon 3 · Melodie', en: 'Tone 3 · Melody', de: 'Ton 3 · Melodie', fr: 'Son 3 · Mélodie', es: 'Tono 3 · Melodía', it: 'Suono 3 · Melodia', pt: 'Som 3 · Melodia', pl: 'Ton 3 · Melodia', tr: 'Ton 3 · Melodi', sv: 'Ton 3 · Melodi', da: 'Tone 3 · Melodi', nb: 'Tone 3 · Melodi', fi: 'Ääni 3 · Melodia', cs: 'Tón 3 · Melodie', el: 'Ήχος 3 · Μελωδία', ru: 'Тон 3 · Мелодия', zh: '铃声 3 · 轻快旋律', 'zh-TW': '鈴聲 3 · 輕快旋律', ja: '音3 · メロディ', ko: '음 3 · 멜로디' },
  { id: 3, nl: 'Toon 4 · Vrolijk', en: 'Tone 4 · Cheerful', de: 'Ton 4 · Fröhlich', fr: 'Son 4 · Joyeux', es: 'Tono 4 · Alegre', it: 'Suono 4 · Allegro', pt: 'Som 4 · Alegre', pl: 'Ton 4 · Wesoły', tr: 'Ton 4 · Neşeli', sv: 'Ton 4 · Glad', da: 'Tone 4 · Munter', nb: 'Tone 4 · Munter', fi: 'Ääni 4 · Iloinen', cs: 'Tón 4 · Veselý', el: 'Ήχος 4 · Χαρούμενος', ru: 'Тон 4 · Весёлый', zh: '铃声 4 · 欢快唤醒', 'zh-TW': '鈴聲 4 · 歡快喚醒', ja: '音4 · あかるい音', ko: '음 4 · 경쾌한 음' },
  { id: 4, nl: 'Toon 5 · Klassiek', en: 'Tone 5 · Classic', de: 'Ton 5 · Klassisch', fr: 'Son 5 · Classique', es: 'Tono 5 · Clásico', it: 'Suono 5 · Classico', pt: 'Som 5 · Clássico', pl: 'Ton 5 · Klasyczny', tr: 'Ton 5 · Klasik', sv: 'Ton 5 · Klassisk', da: 'Tone 5 · Klassisk', nb: 'Tone 5 · Klassisk', fi: 'Ääni 5 · Klassinen', cs: 'Tón 5 · Klasický', el: 'Ήχος 5 · Κλασικός', ru: 'Тон 5 · Классика', zh: '铃声 5 · 经典闹铃', 'zh-TW': '鈴聲 5 · 經典鬧鈴', ja: '音5 · クラシック', ko: '음 5 · 클래식' },
];

export const NAP_DURATION_OPTIONS = [
  { id: 11, mins: 1, ...makeMinLabels(1) },
  { id: 1, mins: 15, ...makeMinLabels(15) },
  { id: 2, mins: 30, ...makeMinLabels(30) },
  { id: 3, mins: 45, ...makeMinLabels(45) },
  { id: 4, mins: 60, ...makeMinLabels(60) },
  { id: 5, mins: 75, ...makeMinLabels(75) },
  { id: 6, mins: 90, ...makeMinLabels(90) },
  { id: 7, mins: 105, ...makeMinLabels(105) },
  { id: 8, mins: 120, ...makeMinLabels(120) },
  { id: 9, mins: 150, ...makeMinLabels(150) },
  { id: 10, mins: 180, ...makeMinLabels(180) },
];

export const WEEKDAYS = [
  { idx: 0, cmd: 90, isoDay: 0 },
  { idx: 1, cmd: 92, isoDay: 1 },
  { idx: 2, cmd: 94, isoDay: 2 },
  { idx: 3, cmd: 96, isoDay: 3 },
  { idx: 4, cmd: 98, isoDay: 4 },
  { idx: 5, cmd: 100, isoDay: 5 },
  { idx: 6, cmd: 102, isoDay: 6 },
];

// Reference Sunday = 2023-01-01 (UTC) so weekday index 0..6 maps cleanly via Intl.DateTimeFormat
export function getWeekdayName(dayIdx, lang, style = 'long') {
  try {
    const d = new Date(Date.UTC(2023, 0, 1 + dayIdx));
    const str = new Intl.DateTimeFormat(lang, { weekday: style, timeZone: 'UTC' }).format(d);
    return str.charAt(0).toUpperCase() + str.slice(1);
  } catch {
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayIdx] || '';
  }
}

export const LUMA_BUILTIN_SONGS = [
  { id: 1, title: 'Sleep Baby Sleep' },
  { id: 2, title: 'Hourglass' },
  { id: 3, title: 'Frère Jacques' },
  { id: 4, title: 'How Lovely the Evening' },
  { id: 5, title: 'Tárrega Lágrima' },
  { id: 6, title: 'What’s the Matter Dear' },
  { id: 7, title: 'Suo Gân' },
  { id: 8, title: 'Watercolor Dreams' },
  { id: 9, title: 'Dance of the Jellyfish' },
  { id: 10, title: 'Inside the Bubble' },
  { id: 11, title: 'Paper Kites' },
  { id: 12, title: 'Crickets in Space' },
  { id: 13, title: 'Pink Noise' },
  { id: 14, title: 'Ocean' },
  { id: 15, title: 'Rain' },
  { id: 16, title: 'Brown Noise' },
  { id: 17, title: 'Nature' },
  { id: 18, title: 'Highway' },
];
