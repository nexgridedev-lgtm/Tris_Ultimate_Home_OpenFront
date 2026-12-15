const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

let games = {};

// ===== Autenticazione utenti =====
const USERS_FILE = path.join(__dirname, 'data', 'users.json');
const USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

function loadUsers() {
    try {
        return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    } catch (err) {
        return {};
    }
}

function saveUsers(users) {
    fs.mkdirSync(path.dirname(USERS_FILE), { recursive: true });
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'));
}

function publicUser(username, user) {
    return { username, createdAt: user.createdAt };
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

function checkGameWin(boardWinners) {
    for (const condition of winConditions) {
        const [a, b, c] = condition;
        if (boardWinners[a] && boardWinners[a] !== 'draw' &&
            boardWinners[a] === boardWinners[b] &&
            boardWinners[a] === boardWinners[c]) {
            return boardWinners[a];
        }
    }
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

app.post('/api/auth/register', (req, res) => {
    const { username, password } = req.body || {};

    if (typeof username !== 'string' || !USERNAME_RE.test(username)) {
        return res.status(400).json({ error: 'Username non valido: 3-20 caratteri, solo lettere, numeri e underscore' });
    }
    if (typeof password !== 'string' || password.length < 6) {
        return res.status(400).json({ error: 'La password deve avere almeno 6 caratteri' });
    }

    const users = loadUsers();
    if (users[username]) {
        return res.status(409).json({ error: 'Username già registrato' });
    }

    const { salt, hash } = hashPassword(password);
    users[username] = { salt, hash, createdAt: new Date().toISOString() };
    saveUsers(users);

    res.status(201).json({ user: publicUser(username, users[username]) });
});

app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body || {};

    const users = loadUsers();
    const user = users[username];

    if (!user || typeof password !== 'string' || !verifyPassword(password, user.salt, user.hash)) {
        return res.status(401).json({ error: 'Username o password non corretti' });
    }

    res.json({ user: publicUser(username, user) });
});

app.post('/api/game/new', (req, res) => {
    const gameId = Date.now().toString();
    games[gameId] = {
        boards: Array(9).fill(null).map(() => Array(9).fill('')),
        boardWinners: Array(9).fill(null),
        currentPlayer: 'X',
        gameActive: true,
        activeGrid: null,
        moveHistory: [],
        scores: { X: 0, O: 0 },
        xStarts: true
    };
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
        return res.json({
            game,
            winner: gameWinner,
            message: `Giocatore ${gameWinner} vince la partita!`
        });
    }

    // Controlla parità
    if (isGameDraw(game.boardWinners)) {
        game.gameActive = false;
        return res.json({
            game,
            message: 'Partita finita in parità!'
        });
    }

    // Cambio turno
    game.currentPlayer = game.currentPlayer === 'X' ? 'O' : 'X';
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
    game.xStarts = !game.xStarts;
    game.currentPlayer = game.xStarts ? 'X' : 'O';

    res.json({ game });
});

app.listen(PORT, () => {
    console.log(`Tris Ultimate server running on http://localhost:${PORT}`);
});
