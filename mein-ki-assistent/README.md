# Mein KI-Assistent

Eine responsive deutschsprachige KI-Chat-Webseite mit:
- Chat über die OpenAI Responses API
- optionaler Websuche
- Datei-Upload und Textextraktion (PDF, DOCX, TXT, MD, CSV, JSON und Quellcode)
- Bildgenerierung
- Spracheingabe über die Browser-Spracherkennung
- Sprachausgabe über die Browser-Stimme
- Unterstützung bei Programmierfragen

## Voraussetzungen
- Node.js 20 oder neuer
- ein OpenAI API-Schlüssel: https://platform.openai.com/api-keys

Wichtig: Ein ChatGPT-Abonnement enthält nicht automatisch API-Guthaben. API-Aufrufe werden separat über die OpenAI Platform abgerechnet.

## Lokal starten

1. ZIP entpacken und im Projektordner ein Terminal öffnen.
2. Abhängigkeiten installieren:

   ```bash
   npm install
   ```

3. `.env.example` in `.env` umbenennen.
4. In `.env` deinen API-Schlüssel eintragen:

   ```env
   OPENAI_API_KEY=dein_api_key
   OPENAI_MODEL=gpt-6.3-astra
   PORT=3000
   ```

5. Server starten:

   ```bash
   npm start
   ```

6. Im Browser `http://localhost:3000` öffnen.

## Hinweise
- Den API-Schlüssel niemals in `public/app.js`, HTML oder GitHub-Commits eintragen. Er gehört ausschließlich in `.env` auf den Server.
- Spracheingabe funktioniert je nach Browser am besten in Chrome oder Edge und benötigt eine sichere Verbindung (localhost gilt als sicher).
- Vor öffentlichem Betrieb Authentifizierung, Rate-Limits, Nutzungsgrenzen, Datenschutz-/Cookie-Hinweise, Upload-Sicherheitsprüfung und Hosting ergänzen.
- Hochgeladene Dateien werden in diesem Starter nur im Arbeitsspeicher verarbeitet und nicht dauerhaft gespeichert.
- Websuche und Bildgenerierung können zusätzliche API-Kosten verursachen.
