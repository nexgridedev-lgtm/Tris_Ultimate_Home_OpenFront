const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const statsDb = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// ===== Persistenza partite =====
const GAMES_FILE = path.join(__dirname, 'data', 'games.json');
const GAMES_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 giorni

function loadGames() {
    try {
        const raw = JSON.parse(fs.readFileSync(GAMES_FILE, 'utf8'));
        const cutoff = Date.now() - GAMES_MAX_AGE_MS;
        const games = {};
        for (const [id, game] of Object.entries(raw)) {
            const updated = Date.parse(game.updatedAt || game.createdAt || 0);
            if (updated && updated < cutoff) continue;
            games[id] = game;
        }
        return games;
    } catch (err) {
        return {};
    }
}

function saveGames() {
    try {
        fs.mkdirSync(path.dirname(GAMES_FILE), { recursive: true });
        fs.writeFileSync(GAMES_FILE, JSON.stringify(games));
    } catch (err) {
        console.error('Impossibile salvare le partite:', err.message);
    }
}

let games = loadGames();

// ===== Autenticazione utenti =====
// Utenti persistiti nel DB (Postgres se DATABASE_URL, altrimenti SQLite)
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'));
}

async function publicUser(username, user) {
    return { username, createdAt: user.createdAt, stats: await statsDb.getStats(username) };
}

const winConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

function checkSubgridWin(board) {
    for (const condition of winConditions) {
        const [a, b, c] = condition;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return board[a];
        }
    }
    if (board.every(cell => cell !== '')) {
        return 'draw';
    }
    return null;
}

// RG-05, RG-07 e RG-08: le griglie patte valgono per entrambi.
// Una sola mossa può chiudere più linee, quindi vanno contate tutte.
function countMetaLines(boardWinners, player) {
    let lines = 0;
    for (const line of winConditions) {
        if (line.every(i => boardWinners[i] === player || boardWinners[i] === 'draw')) {
            lines++;
        }
    }
    return lines;
}

function checkGameWin(boardWinners) {
    const xLines = countMetaLines(boardWinners, 'X');
    const oLines = countMetaLines(boardWinners, 'O');
    if (xLines > oLines) return 'X';
    if (oLines > xLines) return 'O';
    return null;
}

function isGameDraw(boardWinners) {
    return boardWinners.every(winner => winner !== null) && !checkGameWin(boardWinners);
}

function isSubgridFull(board) {
    return board.every(cell => cell !== '');
}

function isCellValid(game, gridIndex, cellIndex) {
    if (!game.gameActive) return false;
    if (game.boardWinners[gridIndex] !== null) return false;
    if (game.boards[gridIndex][cellIndex] !== '') return false;
    if (game.activeGrid !== null && gridIndex !== game.activeGrid) return false;
    return true;
}

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.post('/api/auth/register', async (req, res) => {
    const { username, password } = req.body || {};

    if (typeof username !== 'string' || !USERNAME_RE.test(username)) {
        return res.status(400).json({ error: 'Username non valido: 3-20 caratteri, solo lettere, numeri e underscore' });
    }
    if (typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ error: 'La password deve avere almeno 6 caratteri' });
    }

    if (await statsDb.findUser(username)) {
        return res.status(409).json({ error: 'Username già registrato' });
    }

    const { salt, hash } = hashPassword(password);
    const user = await statsDb.createUser(username, salt, hash);

    res.status(201).json({ user: await publicUser(username, user) });
});

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body || {};

    const user = await statsDb.findUser(username);

    if (!user || typeof password !== 'string' || !verifyPassword(password, user.salt, user.hash)) {
        return res.status(401).json({ error: 'Username o password non corretti' });
    }

    res.json({ user: await publicUser(username, user) });
});

// ===== Statistiche competitive e utenti (Postgres se DATABASE_URL, altrimenti SQLite) =====
app.post('/api/stats/result', async (req, res) => {
    const { username, result, mode } = req.body || {};

    if (typeof username !== 'string' || !username) {
        return res.status(400).json({ error: 'Username richiesto' });
    }
    if (!['win', 'loss', 'draw'].includes(result)) {
        return res.status(400).json({ error: 'Risultato non valido' });
    }
    if (mode !== undefined && !['classic', 'training'].includes(mode)) {
        return res.status(400).json({ error: 'Modalità non valida' });
    }

    if (!(await statsDb.findUser(username))) {
        return res.status(404).json({ error: 'Utente non trovato' });
    }

    await statsDb.recordResult(username, result, mode || 'classic');
    res.json({ stats: await statsDb.getStats(username) });
});

app.get('/api/stats/:username', async (req, res) => {
    if (!(await statsDb.findUser(req.params.username))) {
        return res.status(404).json({ error: 'Utente non trovato' });
    }
    res.json(await statsDb.getStats(req.params.username));
});

// RL-01: X inizia per default. Con la moneta si sorteggia a ogni partita.
function firstPlayer(coinEnabled) {
    return !coinEnabled || Math.random() < 0.5 ? 'X' : 'O';
}

app.post('/api/game/new', (req, res) => {
    const gameId = Date.now().toString();
    const coinEnabled = req.body?.coinEnabled === true;
    const currentPlayer = firstPlayer(coinEnabled);
    games[gameId] = {
        boards: Array(9).fill(null).map(() => Array(9).fill('')),
        boardWinners: Array(9).fill(null),
        currentPlayer,
        gameActive: true,
        activeGrid: null,
        moveHistory: [],
        scores: { X: 0, O: 0 },
        coinEnabled,
        xStarts: currentPlayer === 'X',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    saveGames();
    res.json({ gameId, game: games[gameId] });
});

app.get('/api/game/:gameId', (req, res) => {
    const { gameId } = req.params;
    if (!games[gameId]) {
        return res.status(404).json({ error: 'Game not found' });
    }
    res.json(games[gameId]);
});

app.post('/api/game/:gameId/move', (req, res) => {
    const { gameId } = req.params;
    const { gridIndex, cellIndex, player } = req.body;

    if (!games[gameId]) {
        return res.status(404).json({ error: 'Game not found' });
    }

    const game = games[gameId];

    if (!isCellValid(game, gridIndex, cellIndex)) {
        return res.status(400).json({ error: 'Invalid move' });
    }

    if (game.currentPlayer !== player) {
        return res.status(400).json({ error: 'Not your turn' });
    }

    // Salva stato per undo
    game.moveHistory.push({
        boards: JSON.parse(JSON.stringify(game.boards)),
        boardWinners: [...game.boardWinners],
        currentPlayer: game.currentPlayer,
        activeGrid: game.activeGrid
    });

    // Esegui mossa
    game.boards[gridIndex][cellIndex] = player;
    game.updatedAt = new Date().toISOString();

    // Controlla vittoria griglia
    const subgridWinner = checkSubgridWin(game.boards[gridIndex]);
    if (subgridWinner) {
        game.boardWinners[gridIndex] = subgridWinner;
    }

    // Determina griglia attiva
    const nextActiveGrid = cellIndex;
    if (game.boardWinners[nextActiveGrid] !== null || isSubgridFull(game.boards[nextActiveGrid])) {
        game.activeGrid = null;
    } else {
        game.activeGrid = nextActiveGrid;
    }

    // Controlla vittoria partita
    const gameWinner = checkGameWin(game.boardWinners);
    if (gameWinner) {
        game.gameActive = false;
        game.scores[gameWinner]++;
        game.updatedAt = new Date().toISOString();
        saveGames();
        return res.json({
            game,
            winner: gameWinner,
            message: `Giocatore ${gameWinner} vince la partita!`
        });
    }

    // Controlla parità
    if (isGameDraw(game.boardWinners)) {
        game.gameActive = false;
        game.updatedAt = new Date().toISOString();
        saveGames();
        return res.json({
            game,
            message: 'Partita finita in parità!'
        });
    }

    // Cambio turno
    game.currentPlayer = game.currentPlayer === 'X' ? 'O' : 'X';
    game.updatedAt = new Date().toISOString();
    saveGames();
    res.json({ game });
});

app.post('/api/game/:gameId/undo', (req, res) => {
    const { gameId } = req.params;

    if (!games[gameId]) {
        return res.status(404).json({ error: 'Game not found' });
    }

    const game = games[gameId];

    if (game.moveHistory.length === 0 || !game.gameActive) {
        return res.status(400).json({ error: 'Cannot undo' });
    }

    const lastState = game.moveHistory.pop();
    game.boards = lastState.boards;
    game.boardWinners = lastState.boardWinners;
    game.currentPlayer = lastState.currentPlayer;
    game.activeGrid = lastState.activeGrid;
    game.updatedAt = new Date().toISOString();
    saveGames();

    res.json({ game });
});

app.post('/api/game/:gameId/restart', (req, res) => {
    const { gameId } = req.params;

    if (!games[gameId]) {
        return res.status(404).json({ error: 'Game not found' });
    }

    const game = games[gameId];
    game.boards = Array(9).fill(null).map(() => Array(9).fill(''));
    game.boardWinners = Array(9).fill(null);
    game.gameActive = true;
    game.activeGrid = null;
    game.moveHistory = [];
    game.currentPlayer = firstPlayer(game.coinEnabled);
    game.xStarts = game.currentPlayer === 'X';
    game.updatedAt = new Date().toISOString();
    saveGames();

    res.json({ game });
});

statsDb.init().then(() => {
    app.listen(PORT, () => {
        console.log(`Tris Ultimate server running on http://localhost:${PORT}`);
    });
});
