# Tris Ultimate v1.0

Ultimate Tic-Tac-Toe - Una variante avanzata del classico gioco del Tris.

## Regole del Gioco

### Regole Comuni (RG-01 - RG-09)
- **RG-01**: Il tabellone è formato da 9 griglie piccole 3x3 disposte in una griglia 3x3
- **RG-02**: Si gioca a turni alternati
- **RG-03**: La casella scelta in una griglia piccola determina la griglia attiva dell'avversario
- **RG-04**: Una griglia piccola è conquistata da chi completa tre caselle in fila
- **RG-05**: Una griglia piccola piena senza tris è patta
- **RG-06**: Se la griglia di destinazione è già conquistata o piena, scelta libera
- **RG-07**: Vince la partita chi conquista tre griglie piccole in fila
- **RG-08**: Se tutte le griglie sono decise e nessuno ha tre in fila, parità
- **RG-09**: Il gioco non accetta mosse illegali

### Regole Partita Locale (RL-01 - RL-07)
- **RL-01**: Inizia il giocatore X; nelle partite successive si alternano
- **RL-02**: Nessun limite di tempo per mossa
- **RL-03**: Possibile annullare l'ultima mossa
- **RL-04**: Ogni giocatore sceglie liberamente la propria skin
- **RL-05**: Partite contro bot con scelta livello e chi inizia
- **RL-06**: Chi chiude la pagina interrompe la partita
- **RL-07**: Le partite da guest non contano per statistiche; per gli utenti registrati contano sia le partite classiche sia quelle contro il bot (con dettaglio separato)

## Struttura del Progetto

```
Tris_Ultimate/
├── frontend/
│   ├── index.html    # Interfaccia utente
│   ├── style.css     # Stili
│   └── game.js       # Logica di gioco lato client
└── backend/
    ├── package.json  # Dipendenze Node.js
    └── server.js     # Server Express con API
```

## Nuova home page (stile lobby strategica)

La home è stata ridisegnata ispirandosi **alla struttura visiva** del portale OpenFront,
ma con grafica, simboli e contenuti originali di Tris Ultimate:

- Header dark con logo Nexgride e navigazione GIOCA, SKIN, TORNEI e REGOLE.
- Anteprima illustrativa del tabellone 9x9 con griglie evidenziate.
- Pannelli per bot e tornei (tornei indicati come *in sviluppo*).
- Pulsanti grandi per GIOCA ORA e CONTRO IL BOT.
- Scorciatoie per partita locale, negozio skin e guida alle regole.
- Finestra delle regole con uscita tramite pulsante, sfondo o tasto Esc.

Tutti i pulsanti sono collegati alle schermate già previste dal progetto.
**Non sono state modificate le regole del motore di gioco** e il backend è invariato.
I contenuti SKIN e TORNEI restano le schermate segnaposto già presenti.

Per vedere subito la home senza avviare il backend si può anche aprire
`frontend/index.html` nel browser: il gioco locale usa il motore JavaScript client.

## Come Eseguire

### 1. Installare le dipendenze
```bash
cd backend
npm install
```

### 2. Avviare il server
```bash
npm start
```

### 3. Aprire il browser
Navigare su `http://localhost:3000`

## API Endpoints

### Autenticazione
- `POST /api/auth/register` - Registra un nuovo utente `{ username, password }`
  - Username: 3-20 caratteri, lettere/numeri/underscore
  - Password: minimo 6 caratteri, salvata con hash scrypt + salt
  - Utenti persistiti in `backend/data/users.json` (ignorato da git)
- `POST /api/auth/login` - Login `{ username, password }`, ritorna `{ user }`

### Statistiche
- `POST /api/stats/result` - Registra un risultato `{ username, result, mode }` con `result` = `win` | `loss` | `draw` e `mode` = `classic` | `training`
- `GET /api/stats/:username` - Ritorna `{ wins, losses, draws, botWins, botLosses, botDraws }` dell'utente
- Le statistiche sono salvate su **PostgreSQL** se `DATABASE_URL` è impostata, altrimenti in **SQLite** locale (`backend/data/stats.db`); includono il dettaglio delle partite contro il bot

### Partite
- `POST /api/game/new` - Crea una nuova partita
- `GET /api/game/:gameId` - Ottieni lo stato della partita
- `POST /api/game/:gameId/move` - Esegui una mossa
- `POST /api/game/:gameId/undo` - Annulla l'ultima mossa
- `POST /api/game/:gameId/restart` - Ricomincia la partita

## Funzionalità Implementate

✅ 9 griglie 3x3 (Ultimate Tic-Tac-Toe)
✅ Sistema di griglia attiva
✅ Rilevamento vittoria griglia piccola
✅ Rilevamento vittoria partita
✅ Gestione parità
✅ Validazione mosse illegali
✅ Annullamento ultima mossa
✅ Punteggio
✅ Alternanza chi inizia
✅ Backend con API REST
✅ Sistema di skin (RL-04): 6 skin per X e O, scelta libera nel negozio SKIN, salvata in localStorage
✅ Statistiche competitive: vittorie/sconfitte/parità per utente registrato, con dettaglio separato delle partite contro il bot, pagina STATISTICHE in home
✅ Persistenza: utenti e partite in `backend/data/*.json`, statistiche in Postgres (`DATABASE_URL`) o SQLite locale (`backend/data/stats.db`)

## Hosting

Il progetto include tutto il necessario per il deploy gratuito su Render con database esterno (Neon Postgres free tier).

### Database esterno (Neon, gratis)

1. Crea un account su [neon.tech](https://neon.tech) → **New Project** (il piano free include 0.5 GB storage, più che sufficiente).
2. Copia la **connection string** (`postgresql://...@....neon.tech/...`).
3. Impostala come variabile `DATABASE_URL` nell'ambiente dove gira il backend.

Il modulo `backend/db.js` sceglie automaticamente il database:
- **`DATABASE_URL` impostata** → PostgreSQL (usato in produzione)
- **Non impostata** → SQLite locale `backend/data/stats.db` (sviluppo)

Lo schema tabella `stats` viene creato automaticamente al primo avvio (`CREATE TABLE IF NOT EXISTS`).

### Deploy su Render (gratis)

1. Carica il progetto su GitHub: la cartella `Tris_Ultimate/` deve essere la **root del repository**.
2. Su [render.com](https://render.com): **New → Blueprint** → seleziona il repo.
3. Render legge `render.yaml` e chiede `DATABASE_URL`: incolla la connection string di Neon.
4. Deploy automatico: `npm install` + `node server.js`. Al primo avvio il DB viene inizializzato.
5. Il servizio sarà raggiungibile all'URL `https://tris-ultimate.onrender.com` (o simile) da qualsiasi dispositivo.

File di supporto:
- **`render.yaml`**: blueprint Render (`rootDir: backend`, build `npm install`, avvio `node server.js`, health check `/`, env `DATABASE_URL` con `sync: false` così viene richiesta al deploy).
- **`backend/Procfile`**: `web: node server.js` per piattaforme che usano le Procfile (Heroku, Railway).
- **Variabile `PORT`**: già supportata (`process.env.PORT || 3000`).

### Limiti del piano gratuito

- **Cold start**: Render free va in sospensione dopo ~15 min di inattività; la prima richiesta dopo può richiedere ~30-60 secondi.
- **Filesystem effimero**: `backend/data/users.json` e `games.json` si azzerano a ogni deploy/restart. Le **statistiche sono al sicuro** nel Postgres esterno; account e partite attive no — per renderle persistenti servirebbe un Render Disk (a pagamento) o migrare anch'essi su Postgres.
- **GitHub Pages** ospita solo file statici: può servire `frontend/` ma non può eseguire il backend Express.

Per lo sviluppo locale basta `npm install && npm start` in `backend/`: frontend, API e SQLite girano sullo stesso server.

## Da Implementare

- 🔄 Modalità torneo
- 🔄 Multiplayer online (richiede WebSocket o polling; le API REST attuali non bastano)
- 🔄 Statistiche competitive estese (classifica globale, filtri per modalità)
