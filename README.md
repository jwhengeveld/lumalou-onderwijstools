# Cloud Remote — Bedtime Companion (`play-store-clean` branch)

Schone, **asset-vrije** en **offline-first PWA**-versie van de Bluetooth-afstandsbediening, zonder gekopieerde MP3-bestanden of JSON-bestanden uit de oorspronkelijke Android APK.

## Belangrijkste verschillen t.o.v. `main`

- **0 auteursrechtelijk beschermde APK-assets**: Alle 29 MP3-bestanden (`audio/`) en 17 gekopieerde apparaat-JSON's (`data/devices/`) zijn volledig verwijderd. Totale app-grootte is kleiner dan 200 KB.
- **Neutrale merknaam & disclaimer**: Gebrand als **Cloud Remote — Bedtime Companion** met een duidelijke third-party disclaimer in Nederlands en Engels (geschikt voor Google Play *Impersonation Policy*).
- **100% eigen implementatie**: Volledige Web Bluetooth + P-256 ECDH / AES-128-CTR MPID-verbinding, per-dag bedtijdroutines, slaaptrainer & wekkers, dutjestimer, klokdisplay en eigen afspeellijst-selectie op het apparaat.
- **Volledig offline (PWA)**: Draait 100% lokaal vanuit de Service Worker, ook zonder internetverbinding.

## Verpakken voor Google Play (TWA / Bubblewrap)

Deze branch kan direct worden verpakt als Android App Bundle (`.aab`) met **Google Bubblewrap** (Trusted Web Activity) of **Capacitor** (voor native Android BLE-rechten + Google Play Billing).
