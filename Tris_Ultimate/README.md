# Tris Ultimate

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
- **RL-04**: Ogni giocatore sceglie liberamente la propria skin (da implementare)
- **RL-05**: Partite contro bot con scelta livello e chi inizia (da implementare)
- **RL-06**: Chi chiude la pagina interrompe la partita
- **RL-07**: Le partite locali non contano per statistiche competitive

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

## Hosting su GitHub

- **GitHub Pages** ospita solo file statici: può servire `frontend/` (HTML/CSS/JS) ma **non può eseguire il backend Express**.
- La registrazione/login richiede un backend attivo. Opzioni:
  - Ospitare `backend/` su un servizio Node (es. Render, Railway, Fly.io) e configurare il frontend per chiamare quell'URL.
  - Oppure usare un BaaS (es. Supabase Auth) al posto degli endpoint `/api/auth/*`.
- Per lo sviluppo locale basta `npm start` in `backend/`: frontend e API sono sullo stesso server.

## Da Implementare

- 🔄 Sistema di skin (RL-04)
- ✅ Allenamento contro il bot con tre livelli di difficoltà (IA euristica, migliorabile)
- 🔄 Modalità torneo
- 🔄 Statistiche competitive
- 🔄 Persistenza partite
- 🔄 Multiplayer online
