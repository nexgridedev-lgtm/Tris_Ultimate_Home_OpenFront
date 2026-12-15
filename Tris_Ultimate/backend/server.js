const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

let games = {};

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
