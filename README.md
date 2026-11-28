# Fisher-Price Smart Connect Web

Webversie van de **Fisher-Price Smart Connect** Android-app (`com.fisher_price.android` v8.6.4), gebouwd zonder cloud-afhankelijkheid met directe **Web Bluetooth (BLE)** ondersteuning en alle 29 originele slaapliedjes & muziekbestanden uit de APK.

## Lokaal starten

Web Bluetooth vereist `http://localhost` of HTTPS. Start de lokale server:

```bash
cd SmartConnectWeb
node server.mjs
```

Open daarna in **Google Chrome** of **Microsoft Edge**:

- `http://localhost:8080`

## Functies

- **Web Bluetooth + MPID-crypto (`js/mpid-crypto.js` & `js/ble-engine.js`)**: Volledige browser-implementatie van Mattel's MPID-handshake (P-256 ECDH + 100-ronden AES-128-CTR sleutelafleiding + CRC-8 pakketframing) voor **Lumalou (`GLD09`)**, **Sleepytime Konijn (`GMN58`)** en **Deluxe Soother / Whisper (`GHP38`)**, plus service-discovery voor alle 13 klassieke Smart Connect-apparaten (`E2BCFFF0-...`).
- **Alle 16 officiële apparaten**: Lumalou, Sleepytime Konijn, Whisper, Lamp Soother, Zeepaardje, Bassinet, Babyschommels, Glider, Projectiemobielen en Sleepers — direct testbaar in demo-modus en schakelbaar via het apparatenmenu.
- **29 originele audiotracks**: Alle 6 klassieke stukken, 11 slaapliedjes en 12 Fisher-Price Originals rechtstreeks uit de APK, met ingebouwde speler en slaaptimer.
- **Bluetooth protocollog**: Live overzicht van alle verzonden en ontvangen BLE GATT-commando's in hex.
- **Nederlands & Engels**: Direct schakelbaar in de navigatiebalk.
