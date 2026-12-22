// RL-04: Skin selezionabili liberamente per X e per O.
// Ogni skin definisce colore e simbolo mostrato sulle caselle e sugli overlay.
const SKINS = [
    { id: 'classico', name: 'Classico', x: { color: '#667eea', symbol: '×' }, o: { color: '#e53e3e', symbol: '○' } },
    { id: 'neon', name: 'Neon', x: { color: '#00e5a0', symbol: '×' }, o: { color: '#ff3d8a', symbol: '○' } },
    { id: 'fuoco', name: 'Fuoco', x: { color: '#ff5722', symbol: '✕' }, o: { color: '#42a5f5', symbol: '●' } },
    { id: 'giungla', name: 'Giungla', x: { color: '#7cb342', symbol: '×' }, o: { color: '#fb8c00', symbol: '○' } },
    { id: 'oro', name: 'Oro', x: { color: '#ffd54f', symbol: '✦' }, o: { color: '#90a4ae', symbol: '◆' } },
    { id: 'cyber', name: 'Cyber', x: { color: '#b388ff', symbol: '×' }, o: { color: '#69f0ae', symbol: '○' } }
];
const DEFAULT_SKINS = { x: 'classico', o: 'classico' };

class UltimateTrisGame {
    constructor() {
        // RG-01: 9 griglie 3x3 in una griglia 3x3
        this.boards = Array(9).fill(null).map(() => Array(9).fill(''));
        this.boardWinners = Array(9).fill(null); // null, 'X', 'O', o 'draw'
        this.currentPlayer = 'X'; // Deciso dalla moneta o default
        this.gameActive = true;
        this.activeGrid = null; // null = scelta libera, 0-8 = griglia specifica
        this.moveHistory = []; // Per RL-03: annullare l'ultima mossa
        this.scores = { X: 0, O: 0 };

        // Settings
        this.coinEnabled = false;
        this.gameMode = 'classic'; // 'classic' | 'training'
        this.botDifficulty = 'medium'; // 'easy' | 'medium' | 'hard'
        this.humanPlayer = 'X';
        this.botPlayer = 'O';
        this.timerEnabled = false;
        this.timerSeconds = 30;
        this.timerInterval = null;
        this.remainingTime = 30;

        this.winConditions = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];

        // Elementi DOM
        this.body = document.body;
        this.menuContainer = document.querySelector('.menu-container');
        this.modeContainer = document.getElementById('modeContainer');
        this.settingsContainer = document.getElementById('settingsContainer');
        this.coinOverlay = document.getElementById('coinOverlay');
        this.coin = document.getElementById('coin');
        this.gamePage = document.getElementById('gamePage');
        this.shopContainer = document.getElementById('shopContainer');
        this.statsContainer = document.getElementById('statsContainer');
        this.tournamentContainer = document.getElementById('tournamentContainer');
        this.boardElement = document.getElementById('board');
        this.statusDisplay = document.getElementById('status');
        this.activeGridDisplay = document.getElementById('activeGrid');
        this.restartButton = document.getElementById('restart');
        this.undoButton = document.getElementById('undo');
        this.scoreX = document.getElementById('scoreX');
        this.scoreO = document.getElementById('scoreO');
        this.timerDisplay = document.getElementById('timerDisplay');
        this.timerValue = document.getElementById('timerValue');

        // Settings elements
        this.coinEnabledCheckbox = document.getElementById('coinEnabled');
        this.timerEnabledCheckbox = document.getElementById('timerEnabled');
        this.timerSecondsInput = document.getElementById('timerSeconds');
        this.timerSecondsContainer = document.getElementById('timerSecondsContainer');
        this.botDifficultyContainer = document.getElementById('botDifficultyContainer');

        // Menu buttons
        this.newGameButton = document.getElementById('newGame');
        this.modeClassicButton = document.getElementById('modeClassic');
        this.modeTrainingButton = document.getElementById('modeTraining');
        this.modeTournamentButton = document.getElementById('modeTournament');
        this.backToMenuFromModesButton = document.getElementById('backToMenuFromModes');
        this.backToMenuFromTournamentButton = document.getElementById('backToMenuFromTournament');
        this.startGameButton = document.getElementById('startGame');
        this.backToMenuButton = document.getElementById('backToMenu');
        this.backToMenuFromSettingsButton = document.getElementById('backToMenuFromSettings');
        this.backToMenuFromShopButton = document.getElementById('backToMenuFromShop');
        // Home OpenFront-style: controlli di navigazione e guida rapida.
        this.homeBrand = document.getElementById('homeBrand');
        this.homeNavPlay = document.getElementById('homeNavPlay');
        this.homeNavShop = document.getElementById('homeNavShop');
        this.homeNavTournament = document.getElementById('homeNavTournament');
        this.homeNavRules = document.getElementById('homeNavRules');
        this.homeBotButton = document.getElementById('homeBot');
        this.homeRulesOverlay = document.getElementById('homeRulesOverlay');
        this.homeRulesCloseButton = document.getElementById('homeRulesClose');
        this.homeRulesPlayButton = document.getElementById('homeRulesPlay');
        this.authButton = document.getElementById('authButton');
        this.authLabel = document.getElementById('authLabel');
        this.authOverlay = document.getElementById('authOverlay');
        this.authForm = document.getElementById('authForm');
        this.authUsername = document.getElementById('authUsername');
        this.authPassword = document.getElementById('authPassword');
        this.authSubmit = document.getElementById('authSubmit');
        this.authToggle = document.getElementById('authToggle');
        this.authClose = document.getElementById('authClose');
        this.authMessage = document.getElementById('authMessage');
        this.authMode = 'login';
        this.homeNavStats = document.getElementById('homeNavStats');
        this.backToMenuFromStatsButton = document.getElementById('backToMenuFromStats');
        this.shopContent = document.getElementById('shopContent');
        this.statsContent = document.getElementById('statsContent');

        // RL-04: skin scelte, salvate in localStorage
        this.skins = this.loadSkins();
        this.applySkins();

        this.initializeHomePreview();
        this.initializeAuth();
        this.renderShop();

        this.initializeNavigation();
        this.initializeSettings();
        this.createBoard(); // Crea il tabellone una sola volta
        this.initializeGame();
    }

    initializeNavigation() {
        this.newGameButton.addEventListener('click', () => this.showModeSelect());
        this.modeClassicButton.addEventListener('click', () => {
            this.gameMode = 'classic';
            this.showSettings();
        });
        this.modeTrainingButton.addEventListener('click', () => {
            this.gameMode = 'training';
            this.showSettings();
        });
        this.modeTournamentButton.addEventListener('click', () => this.showTournament());
        this.backToMenuFromModesButton.addEventListener('click', () => this.showMenu());
        this.backToMenuFromTournamentButton.addEventListener('click', () => this.showMenu());
        this.startGameButton.addEventListener('click', () => this.initGameStart());
        this.backToMenuButton.addEventListener('click', () => this.showMenu());
        this.backToMenuFromSettingsButton.addEventListener('click', () => this.showMenu());
        this.backToMenuFromShopButton.addEventListener('click', () => this.showMenu());
        this.homeNavStats.addEventListener('click', () => this.showStats());
        this.backToMenuFromStatsButton.addEventListener('click', () => this.showMenu());

        // Collegamenti della nuova home alle schermate già esistenti.
        this.homeBrand.addEventListener('click', () => this.showMenu());
        this.homeNavPlay.addEventListener('click', () => this.showMenu());
        this.homeNavShop.addEventListener('click', () => this.showShop());
        this.homeNavTournament.addEventListener('click', () => this.showTournament());
        this.homeBotButton.addEventListener('click', () => this.startModeSetup('training'));
        this.homeNavRules.addEventListener('click', () => this.openRules());
        this.homeRulesCloseButton.addEventListener('click', () => this.closeRules());
        this.homeRulesPlayButton.addEventListener('click', () => {
            this.closeRules();
            this.showModeSelect();
        });
        this.homeRulesOverlay.addEventListener('click', (event) => {
            if (event.target === this.homeRulesOverlay) this.closeRules();
        });
        document.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;
            if (!this.homeRulesOverlay.hidden) this.closeRules();
            if (!this.authOverlay.hidden) this.closeAuth();
        });
    }

    // ===== Autenticazione =====
    initializeAuth() {
        const saved = localStorage.getItem('trisUser');
        if (saved) {
            try {
                const user = JSON.parse(saved);
                this.currentUser = user.username;
                this.authLabel.textContent = user.username.toUpperCase();
            } catch (err) {
                localStorage.removeItem('trisUser');
            }
        }

        this.authButton.addEventListener('click', () => this.openAuth());
        this.authClose.addEventListener('click', () => this.closeAuth());
        this.authOverlay.addEventListener('click', (event) => {
            if (event.target === this.authOverlay) this.closeAuth();
        });
        this.authToggle.addEventListener('click', () => {
            this.authMode = this.authMode === 'login' ? 'register' : 'login';
            this.updateAuthForm();
        });
        this.authForm.addEventListener('submit', (event) => {
            event.preventDefault();
            this.submitAuth();
        });
    }

    updateAuthForm() {
        const isRegister = this.authMode === 'register';
        document.getElementById('authTitle').textContent = isRegister ? 'REGISTRATI' : 'ACCESSO';
        this.authSubmit.textContent = isRegister ? 'CREA ACCOUNT' : 'ACCEDI';
        this.authToggle.textContent = isRegister
            ? 'Hai già un account? Accedi'
            : 'Non hai un account? Registrati';
        this.authMessage.textContent = '';
        this.authMessage.classList.remove('ok');
    }

    openAuth() {
        this.authMode = 'login';
        this.authForm.reset();
        this.updateAuthForm();
        this.authOverlay.hidden = false;
        this.authUsername.focus();
    }

    closeAuth() {
        this.authOverlay.hidden = true;
    }

    async submitAuth() {
        const username = this.authUsername.value.trim();
        const password = this.authPassword.value;
        this.authMessage.textContent = '';
        this.authSubmit.disabled = true;

        try {
            const response = await fetch(`/api/auth/${this.authMode}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Errore durante autenticazione');
            }

            this.currentUser = data.user.username;
            localStorage.setItem('trisUser', JSON.stringify(data.user));
            this.authLabel.textContent = data.user.username.toUpperCase();
            this.authMessage.textContent = this.authMode === 'register' ? 'Account creato!' : 'Benvenuto!';
            this.authMessage.classList.add('ok');
            setTimeout(() => this.closeAuth(), 600);
        } catch (err) {
            this.authMessage.textContent = err.message;
        } finally {
            this.authSubmit.disabled = false;
        }
    }

    startModeSetup(mode) {
        this.gameMode = mode;
        this.showSettings();
    }

    openRules() {
        this.rulesReturnSection = this.navSection || 'play';
        this.homeRulesOverlay.hidden = false;
        this.setActiveNav('rules');
        this.homeRulesCloseButton.focus();
    }

    closeRules() {
        this.homeRulesOverlay.hidden = true;
        this.setActiveNav(this.rulesReturnSection || 'play');
    }

    // Anteprima esclusivamente decorativa: non modifica lo stato di gioco.
    initializeHomePreview() {
        const preview = document.getElementById('homeBoardPreview');
        if (!preview) return;
        const sample = [
            ['X', '', 'O', '', 'X', '', 'O', '', 'X'],
            ['', 'O', '', 'X', '', 'O', '', 'X', ''],
            ['O', '', '', '', 'X', '', '', '', 'X'],
            ['O', '', 'X', '', 'X', '', '', '', 'O'],
            ['X', 'O', '', '', 'X', '', 'O', '', ''],
            ['', 'O', '', 'X', '', '', 'X', '', 'O'],
            ['', '', 'X', '', 'O', '', '', 'X', ''],
            ['O', '', '', 'X', 'O', '', '', '', 'X'],
            ['X', '', 'O', '', '', 'X', 'O', '', '']
        ];
        const fragment = document.createDocumentFragment();
        sample.forEach((cells, boardIndex) => {
            const grid = document.createElement('div');
            grid.className = 'home-preview-subgrid';
            if (boardIndex === 4) grid.classList.add('is-focus');
            if (boardIndex === 0) grid.classList.add('is-won-x');
            if (boardIndex === 6) grid.classList.add('is-won-o');
            cells.forEach(mark => {
                const cell = document.createElement('span');
                cell.className = 'home-preview-cell';
                if (mark === 'O') cell.classList.add('is-o');
                cell.textContent = mark === 'X' ? '×' : mark === 'O' ? '○' : '';
                grid.appendChild(cell);
            });
            fragment.appendChild(grid);
        });
        preview.appendChild(fragment);
    }

    initializeSettings() {
        this.coinEnabledCheckbox.addEventListener('change', () => {
            // Nessuna azione aggiuntiva necessaria
        });

        this.timerEnabledCheckbox.addEventListener('change', () => {
            this.timerSecondsContainer.style.display = this.timerEnabledCheckbox.checked ? 'flex' : 'none';
        });
    }

    hideAllContainers() {
        this.menuContainer.style.display = 'none';
        this.modeContainer.style.display = 'none';
        this.settingsContainer.style.display = 'none';
        this.coinOverlay.style.display = 'none';
        this.gamePage.style.display = 'none';
        this.shopContainer.style.display = 'none';
        this.statsContainer.style.display = 'none';
        this.tournamentContainer.style.display = 'none';
        this.closeRules();
    }

    setActiveNav(section) {
        this.navSection = section;
        const links = {
            play: this.homeNavPlay,
            shop: this.homeNavShop,
            tournament: this.homeNavTournament,
            stats: this.homeNavStats,
            rules: this.homeNavRules
        };
        Object.values(links).forEach(link => link.classList.remove('is-active'));
        if (links[section]) links[section].classList.add('is-active');
    }

    showMenu() {
        this.hideAllContainers();
        this.menuContainer.style.display = 'block';
        this.body.className = 'menu-page';
        this.setActiveNav('play');
        this.stopTimer();
    }

    showModeSelect() {
        this.hideAllContainers();
        this.modeContainer.style.display = 'block';
        this.body.className = 'menu-page';
        this.setActiveNav('play');
        this.stopTimer();
    }

    showSettings() {
        this.hideAllContainers();
        this.settingsContainer.style.display = 'block';
        this.botDifficultyContainer.style.display = this.gameMode === 'training' ? 'block' : 'none';
        this.body.className = 'menu-page';
        this.setActiveNav('play');
    }

    initGameStart() {
        // Salva impostazioni
        this.coinEnabled = this.coinEnabledCheckbox.checked;
        this.timerEnabled = this.timerEnabledCheckbox.checked;
        this.timerSeconds = Math.min(Math.max(parseInt(this.timerSecondsInput.value) || 30, 5), 300);
        this.timerSecondsInput.value = this.timerSeconds;
        const difficulty = document.querySelector('input[name="botDifficulty"]:checked');
        this.botDifficulty = difficulty ? difficulty.value : 'medium';

        this.hideAllContainers();

        if (this.coinEnabled) {
            this.flipCoin();
        } else {
            // Default: X inizia
            this.currentPlayer = 'X';
            this.startGame();
        }
    }

    flipCoin() {
        this.coinOverlay.style.display = 'flex';
        this.coinOverlay.querySelector('.coin-text').textContent = 'Decidendo chi inizia...';

        // Decide random winner
        const randomWinner = Math.random() < 0.5 ? 'X' : 'O';

        // Reset coin animation
        this.coin.classList.remove('flipping', 'result-x', 'result-o');

        // Force reflow
        void this.coin.offsetWidth;

        // Start coin flip animation, fermandosi sulla faccia del vincitore
        this.coin.classList.add('flipping', randomWinner === 'X' ? 'result-x' : 'result-o');

        // After animation, show game
        setTimeout(() => {
            this.currentPlayer = randomWinner;
            this.coinOverlay.querySelector('.coin-text').textContent = `Inizia ${randomWinner}!`;
            this.startGame();
        }, 2000);
    }

    startGame() {
        this.coinOverlay.style.display = 'none';
        this.gamePage.style.display = 'flex';
        this.setActiveNav('play');

        // Mostra/nascondi timer
        this.timerDisplay.style.display = this.timerEnabled ? 'block' : 'none';

        this.resetGame();
        this.updateBackgroundForTurn();
        this.updateBoard();

        // Avvia timer se abilitato
        if (this.timerEnabled) {
            this.startTimer();
        }

        this.maybeBotMove();
    }

    // In modalità allenamento, fa muovere il bot quando tocca a lui
    maybeBotMove() {
        if (this.gameMode === 'training' && this.gameActive && this.currentPlayer === this.botPlayer) {
            const delays = { easy: 800, medium: 500, hard: 400 };
            setTimeout(() => this.botMove(), delays[this.botDifficulty] || 500);
        }
    }

    // Facile: spesso casuale, vince/blocca solo per fortuna
    // Medio: euristica base
    // Difficile: euristica + lookahead 1 mossa (vittorie multiple, minacce, trappole)
    getBotMove() {
        const moves = this.getValidMoves();
        if (moves.length === 0) return null;

        // Facile: una volta su due sceglie una mossa completamente casuale
        if (this.botDifficulty === 'easy' && Math.random() < 0.5) {
            return moves[Math.floor(Math.random() * moves.length)];
        }

        const noise = { easy: 30, medium: 4, hard: 1 }[this.botDifficulty] || 4;
        let best = null;
        let bestScore = -Infinity;

        for (const move of moves) {
            let score = Math.random() * noise;

            // Vincita immediata della sotto-griglia
            if (this.wouldWinSubgrid(move.grid, this.botPlayer, move.cell)) {
                score += 100;
                // Preferisci inviare l'avversario in una griglia già decisa
                if (this.boardWinners[move.cell] !== null || this.isSubgridFull(move.cell)) {
                    score += 8;
                }
            } else if (this.wouldWinSubgrid(move.grid, this.humanPlayer, move.cell)) {
                // Blocco della vittoria immediata avversaria
                score += 80;
            } else {
                // Evita di inviare l'avversario in una griglia dove può vincere subito
                const target = move.cell;
                if (this.boardWinners[target] === null && !this.isSubgridFull(target)
                    && this.hasImmediateWin(target, this.humanPlayer)) {
                    score -= 30;
                }
                // Preferisci il centro e le caselle che consolidano la sotto-griglia
                if (move.cell === 4) score += 3;
            }

            // Difficile: valuta la posizione dopo la mossa (lookahead 1 ply)
            if (this.botDifficulty === 'hard') {
                score += this.evaluateMoveHard(move);
            }

            if (score > bestScore) {
                bestScore = score;
                best = move;
            }
        }

        return best;
    }

    // Simula la mossa del bot e valuta la posizione risultante
    evaluateMoveHard(move) {
        const boards = this.boards.map(b => b.slice());
        const boardWinners = [...this.boardWinners];
        boards[move.grid][move.cell] = this.botPlayer;

        // La mossa vince la sotto-griglia?
        const subgridFull = boards[move.grid].every(c => c !== '');
        const subWon = this.wouldWinSubgrid(move.grid, this.botPlayer, move.cell, boards[move.grid]);
        if (subWon) {
            boardWinners[move.grid] = this.botPlayer;
        } else if (subgridFull) {
            boardWinners[move.grid] = 'draw';
        }

        // Conta i tris meta rivendicabili dopo la mossa (le parità valgono per entrambi)
        const claimable = (player, i) => boardWinners[i] === player || boardWinners[i] === 'draw';
        let botMeta = 0;
        let humanMeta = 0;
        for (const [a, b, c] of this.winConditions) {
            if (claimable(this.botPlayer, a) && claimable(this.botPlayer, b) && claimable(this.botPlayer, c)) botMeta++;
            if (claimable(this.humanPlayer, a) && claimable(this.humanPlayer, b) && claimable(this.humanPlayer, c)) humanMeta++;
        }

        let score = 0;
        // Più tris del bot = vantaggio; vantaggio stretto = partita vinta
        if (botMeta > humanMeta) {
            score += botMeta > 0 ? 400 : 0;
        } else if (humanMeta > botMeta) {
            score -= 200;
        }

        // Griglia attiva per l'avversario dopo questa mossa
        const target = move.cell;
        const targetDead = boardWinners[target] !== null || boards[target].every(c => c !== '');
        const nextGrid = targetDead ? null : target;

        if (nextGrid !== null) {
            // Penalizza se l'umano può vincere subito nella griglia inviata
            if (this.hasImmediateWin(nextGrid, this.humanPlayer, boards)) {
                score -= 60;
            }
            // Premia se il bot crea una minaccia di vittoria immediata
            if (this.hasImmediateWin(nextGrid, this.botPlayer, boards)) {
                score += 25;
            }
        }

        return score;
    }

    getValidMoves() {
        const moves = [];
        for (let g = 0; g < 9; g++) {
            if (this.boardWinners[g] !== null) continue;
            if (this.activeGrid !== null && g !== this.activeGrid) continue;
            for (let c = 0; c < 9; c++) {
                if (this.boards[g][c] === '') {
                    moves.push({ grid: g, cell: c });
                }
            }
        }
        return moves;
    }

    wouldWinSubgrid(gridIndex, player, cellIndex, board = null) {
        const b = (board || this.boards[gridIndex]).slice();
        b[cellIndex] = player;
        for (const [a, c, d] of this.winConditions) {
            if (b[a] && b[a] === b[c] && b[a] === b[d]) {
                return true;
            }
        }
        return false;
    }

    hasImmediateWin(gridIndex, player, boards = this.boards) {
        for (let c = 0; c < 9; c++) {
            if (boards[gridIndex][c] === '' && this.wouldWinSubgrid(gridIndex, player, c, boards[gridIndex])) {
                return true;
            }
        }
        return false;
    }

    botMove() {
        const move = this.getBotMove();
        if (move) {
            this.handleCellClick(move.grid, move.cell, true);
        }
    }

    showShop() {
        this.hideAllContainers();
        this.shopContainer.style.display = 'block';
        this.body.className = 'menu-page';
        this.setActiveNav('shop');
        this.stopTimer();
    }

    showTournament() {
        this.hideAllContainers();
        this.tournamentContainer.style.display = 'block';
        this.body.className = 'menu-page';
        this.setActiveNav('tournament');
        this.stopTimer();
    }

    // ===== Skin (RL-04) =====
    loadSkins() {
        try {
            const saved = JSON.parse(localStorage.getItem('trisSkins') || 'null');
            if (saved && SKINS.some(s => s.id === saved.x) && SKINS.some(s => s.id === saved.o)) {
                return { x: saved.x, o: saved.o };
            }
        } catch (err) {
            // localStorage non disponibile o dati corrotti: usa i default
        }
        return { ...DEFAULT_SKINS };
    }

    saveSkins() {
        try {
            localStorage.setItem('trisSkins', JSON.stringify(this.skins));
        } catch (err) {
            // Persistenza non disponibile: le skin restano solo per la sessione
        }
    }

    skinFor(player) {
        return SKINS.find(s => s.id === this.skins[player.toLowerCase()]) || SKINS[0];
    }

    // Simbolo mostrato in tabellone per X/O in base alla skin scelta
    symbolFor(player) {
        return player === 'X' ? this.skinFor('X').x.symbol : this.skinFor('O').o.symbol;
    }

    // Applica i colori skin come variabili CSS ereditate da tutto il documento
    applySkins() {
        const root = document.documentElement.style;
        const xSkin = this.skinFor('X');
        const oSkin = this.skinFor('O');
        root.setProperty('--x-color', xSkin.x.color);
        root.setProperty('--o-color', oSkin.o.color);
        root.setProperty('--accent-color', xSkin.x.color);
    }

    renderShop() {
        if (!this.shopContent) return;
        const intro = document.createElement('p');
        intro.className = 'skin-shop-intro';
        intro.textContent = 'Ogni giocatore sceglie liberamente la propria skin. I colori e i simboli si applicano subito al tabellone.';

        const sections = [
            { player: 'X', title: 'Skin Giocatore X', color: this.skinFor('X').x.color },
            { player: 'O', title: 'Skin Giocatore O', color: this.skinFor('O').o.color }
        ];

        this.shopContent.innerHTML = '';
        this.shopContent.appendChild(intro);

        for (const section of sections) {
            const wrap = document.createElement('div');
            wrap.className = 'skin-section';

            const title = document.createElement('div');
            title.className = 'skin-section-title';
            const dot = document.createElement('span');
            dot.className = 'skin-dot';
            dot.style.background = section.color;
            title.appendChild(dot);
            title.appendChild(document.createTextNode(section.title));
            wrap.appendChild(title);

            const grid = document.createElement('div');
            grid.className = 'skin-grid';

            for (const skin of SKINS) {
                const card = document.createElement('button');
                card.type = 'button';
                card.className = 'skin-card';
                const isSelected = this.skins[section.player.toLowerCase()] === skin.id;
                if (isSelected) card.classList.add('is-selected');

                const preview = document.createElement('span');
                preview.className = 'skin-card-preview';
                const xMark = document.createElement('span');
                xMark.textContent = skin.x.symbol;
                xMark.style.color = skin.x.color;
                const oMark = document.createElement('span');
                oMark.textContent = skin.o.symbol;
                oMark.style.color = skin.o.color;
                preview.appendChild(xMark);
                preview.appendChild(oMark);

                const name = document.createElement('span');
                name.className = 'skin-card-name';
                name.textContent = skin.name;

                card.appendChild(preview);
                card.appendChild(name);
                if (isSelected) {
                    const badge = document.createElement('span');
                    badge.className = 'skin-card-badge';
                    badge.textContent = 'SELEZIONATA';
                    card.appendChild(badge);
                }

                card.addEventListener('click', () => this.selectSkin(section.player, skin.id));
                grid.appendChild(card);
            }

            wrap.appendChild(grid);
            this.shopContent.appendChild(wrap);
        }
    }

    selectSkin(player, skinId) {
        this.skins[player.toLowerCase()] = skinId;
        this.saveSkins();
        this.applySkins();
        this.renderShop();
        this.updateBoard();
    }

    // ===== Statistiche competitive =====
    async recordResult(result) {
        // Partite classiche e di allenamento di utenti registrati contano
        if (!this.currentUser || !['classic', 'training'].includes(this.gameMode)) return;
        try {
            await fetch('/api/stats/result', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: this.currentUser, result, mode: this.gameMode })
            });
        } catch (err) {
            // Statistiche non critiche: ignora errori di rete
        }
    }

    showStats() {
        this.hideAllContainers();
        this.statsContainer.style.display = 'block';
        this.body.className = 'menu-page';
        this.setActiveNav('stats');
        this.stopTimer();
        this.renderStats();
    }

    async renderStats() {
        if (!this.statsContent) return;
        if (!this.currentUser) {
            this.statsContent.innerHTML = '';
            const note = document.createElement('p');
            note.className = 'stats-login-note';
            note.innerHTML = 'Accedi per vedere le tue statistiche. ';
            const loginBtn = document.createElement('button');
            loginBtn.type = 'button';
            loginBtn.textContent = 'ACCEDI';
            loginBtn.addEventListener('click', () => this.openAuth());
            note.appendChild(loginBtn);
            this.statsContent.appendChild(note);
            return;
        }

        try {
            const response = await fetch(`/api/stats/${encodeURIComponent(this.currentUser)}`);
            if (!response.ok) throw new Error('not found');
            const stats = await response.json();
            const total = stats.wins + stats.losses + stats.draws;
            const winRate = total > 0 ? Math.round((stats.wins / total) * 100) : 0;

            const botTotal = stats.botWins + stats.botLosses + stats.botDraws;
            const botWinRate = botTotal > 0 ? Math.round((stats.botWins / botTotal) * 100) : 0;

            this.statsContent.innerHTML = `
                <div class="stats-grid">
                    <div class="stats-card stats-win"><span class="stats-value">${stats.wins}</span><span class="stats-label">Vittorie</span></div>
                    <div class="stats-card stats-loss"><span class="stats-value">${stats.losses}</span><span class="stats-label">Sconfitte</span></div>
                    <div class="stats-card stats-draw"><span class="stats-value">${stats.draws}</span><span class="stats-label">Parità</span></div>
                    <div class="stats-card"><span class="stats-value">${winRate}%</span><span class="stats-label">Vittorie %</span></div>
                </div>
                <h3 class="skin-section-title"><span class="skin-dot" style="background:#fb8c00"></span> Contro il Bot</h3>
                <div class="stats-grid">
                    <div class="stats-card stats-win"><span class="stats-value">${stats.botWins}</span><span class="stats-label">Vittorie</span></div>
                    <div class="stats-card stats-loss"><span class="stats-value">${stats.botLosses}</span><span class="stats-label">Sconfitte</span></div>
                    <div class="stats-card stats-draw"><span class="stats-value">${stats.botDraws}</span><span class="stats-label">Parità</span></div>
                    <div class="stats-card"><span class="stats-value">${botWinRate}%</span><span class="stats-label">Vittorie %</span></div>
                </div>
                <p class="stats-skins">Skin X: <strong>${this.skinFor('X').name}</strong> · Skin O: <strong>${this.skinFor('O').name}</strong></p>
            `;
        } catch (err) {
            this.statsContent.innerHTML = '<p class="stats-login-note">Impossibile caricare le statistiche. Riprova più tardi.</p>';
        }
    }

    updateBackgroundForTurn() {
        if (this.gameActive) {
            this.body.className = this.currentPlayer === 'X' ? 'turn-x' : 'turn-o';
        } else {
            this.body.className = 'menu-page';
        }
    }

    // Timer methods
    startTimer() {
        this.remainingTime = this.timerSeconds;
        this.updateTimerDisplay();

        this.timerInterval = setInterval(() => {
            this.remainingTime--;
            this.updateTimerDisplay();

            if (this.remainingTime <= 0) {
                this.handleTimeout();
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    resetTimer() {
        this.stopTimer();
        if (this.timerEnabled && this.gameActive) {
            this.startTimer();
        }
    }

    updateTimerDisplay() {
        this.timerValue.textContent = this.remainingTime;

        if (this.remainingTime <= 5) {
            this.timerDisplay.classList.add('warning');
        } else {
            this.timerDisplay.classList.remove('warning');
        }
    }

    handleTimeout() {
        this.stopTimer();
        // Il giocatore perde il turno, passa all'avversario
        this.statusDisplay.textContent = `Tempo scaduto! Turno passato a ${this.currentPlayer === 'X' ? 'O' : 'X'}`;
        this.timerDisplay.classList.add('skipped');

        setTimeout(() => {
            this.timerDisplay.classList.remove('skipped');
            this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
            this.updateStatus();
            this.updateBackgroundForTurn();
            this.resetTimer();
            this.updateBoard();
            this.maybeBotMove();
        }, 1000);
    }

    // Crea il tabellone una sola volta all'inizio
    createBoard() {
        this.boardElement.innerHTML = '';
        this.subgrids = [];
        this.cells = [];

        for (let gridIndex = 0; gridIndex < 9; gridIndex++) {
            const subgrid = document.createElement('div');
            subgrid.className = 'subgrid';
            subgrid.dataset.grid = gridIndex;
            this.subgrids.push(subgrid);

            for (let cellIndex = 0; cellIndex < 9; cellIndex++) {
                const cell = document.createElement('button');
                cell.className = 'cell';
                cell.dataset.grid = gridIndex;
                cell.dataset.cell = cellIndex;
                cell.addEventListener('click', () => this.handleCellClick(gridIndex, cellIndex));
                subgrid.appendChild(cell);
                this.cells.push(cell);
            }

            this.boardElement.appendChild(subgrid);
        }
    }

    // Aggiorna solo il contenuto, non ricrea il DOM
    updateBoard() {
        for (let gridIndex = 0; gridIndex < 9; gridIndex++) {
            const subgrid = this.subgrids[gridIndex];

            // Rimuovi classi vecchie
            subgrid.classList.remove('active', 'won-x', 'won-o', 'draw');

            // Rimuovi overlay se esiste
            const existingOverlay = subgrid.querySelector('.subgrid-overlay');
            if (existingOverlay) {
                existingOverlay.remove();
            }

            // Aggiungi overlay se la griglia è stata vinta
            if (this.boardWinners[gridIndex]) {
                const winner = this.boardWinners[gridIndex];
                subgrid.classList.add(winner === 'draw' ? 'draw' : `won-${winner.toLowerCase()}`);

                const overlay = document.createElement('div');
                overlay.className = `subgrid-overlay ${winner.toLowerCase()}`;
                if (winner === 'draw') {
                    overlay.innerHTML = `<span class="overlay-half overlay-x">${this.symbolFor('X')}</span><span class="overlay-half overlay-o">${this.symbolFor('O')}</span>`;
                } else {
                    overlay.textContent = this.symbolFor(winner);
                }
                subgrid.appendChild(overlay);
            }

            // Evidenzia griglia attiva
            if (this.activeGrid === gridIndex || this.activeGrid === null) {
                subgrid.classList.add('active');
            }

            // Aggiorna celle
            for (let cellIndex = 0; cellIndex < 9; cellIndex++) {
                const cell = subgrid.querySelector(`[data-cell="${cellIndex}"]`);
                const mark = this.boards[gridIndex][cellIndex];
                cell.textContent = mark ? this.symbolFor(mark) : '';
                cell.classList.remove('x', 'o');

                if (this.boards[gridIndex][cellIndex]) {
                    cell.classList.add(this.boards[gridIndex][cellIndex].toLowerCase());
                }

                // RG-09: Disabilita celle non valide
                cell.disabled = !this.isCellValid(gridIndex, cellIndex);
            }
        }
    }

    initializeGame() {
        this.updateBoard();
        this.restartButton.addEventListener('click', () => this.restartGame());
        this.undoButton.addEventListener('click', () => this.undoMove());
        this.updateStatus();
    }

    resetGame() {
        this.boards = Array(9).fill(null).map(() => Array(9).fill(''));
        this.boardWinners = Array(9).fill(null);
        this.gameActive = true;
        this.activeGrid = null;
        this.moveHistory = [];
        this.updateStatus();
    }

    isCellValid(gridIndex, cellIndex) {
        // RG-09: Partita finita
        if (!this.gameActive) return false;

        // RG-09: Griglia già decisa
        if (this.boardWinners[gridIndex] !== null) return false;

        // RG-09: Casella occupata
        if (this.boards[gridIndex][cellIndex] !== '') return false;

        // RG-09: Fuori dalla griglia attiva (se specificata)
        if (this.activeGrid !== null && gridIndex !== this.activeGrid) return false;

        return true;
    }

    handleCellClick(gridIndex, cellIndex, isBot = false) {
        // In allenamento l'umano non può muovere durante il turno del bot
        if (this.gameMode === 'training' && this.currentPlayer === this.botPlayer && !isBot) return;
        if (!this.isCellValid(gridIndex, cellIndex)) return;

        // Salva stato per undo
        this.moveHistory.push({
            boards: JSON.parse(JSON.stringify(this.boards)),
            boardWinners: [...this.boardWinners],
            currentPlayer: this.currentPlayer,
            activeGrid: this.activeGrid
        });

        // Esegui mossa
        this.boards[gridIndex][cellIndex] = this.currentPlayer;

        // Controlla se la griglia piccola è stata vinta
        this.checkSubgridWin(gridIndex);

        // RG-03: La casella scelta determina la griglia attiva dell'avversario
        const nextActiveGrid = cellIndex;

        // RG-06: Se la griglia di destinazione è già conquistata o piena, scelta libera
        if (this.boardWinners[nextActiveGrid] !== null || this.isSubgridFull(nextActiveGrid)) {
            this.activeGrid = null;
        } else {
            this.activeGrid = nextActiveGrid;
        }

        // Controlla vittoria partita
        const gameWinner = this.checkGameWin();
        if (gameWinner) {
            this.gameActive = false;
            this.scores[gameWinner]++;
            this.updateScore();
            // L'utente registrato gioca come humanPlayer (X di default)
            this.recordResult(gameWinner === this.humanPlayer ? 'win' : 'loss');
            this.statusDisplay.textContent = `Giocatore ${gameWinner} vince la partita!`;
            this.activeGridDisplay.textContent = 'Partita finita';
            this.stopTimer();
            this.updateBackgroundForTurn();
            this.updateBoard();
            return;
        }

        // RG-08: Controlla parità
        if (this.isGameDraw()) {
            this.gameActive = false;
            this.recordResult('draw');
            this.statusDisplay.textContent = 'Partita finita in parità!';
            this.activeGridDisplay.textContent = 'Partita finita';
            this.stopTimer();
            this.updateBackgroundForTurn();
            this.updateBoard();
            return;
        }

        // RG-02: Turno alternato
        this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
        this.updateStatus();
        this.updateBackgroundForTurn();
        this.resetTimer();
        this.updateBoard();
        this.maybeBotMove();
    }

    checkSubgridWin(gridIndex) {
        const board = this.boards[gridIndex];

        for (const condition of this.winConditions) {
            const [a, b, c] = condition;
            if (board[a] && board[a] === board[b] && board[a] === board[c]) {
                // RG-04: Griglia conquistata
                this.boardWinners[gridIndex] = board[a];
                return;
            }
        }

        // RG-05: Griglia piena senza tris = patta
        if (board.every(cell => cell !== '')) {
            this.boardWinners[gridIndex] = 'draw';
        }
    }

    isSubgridFull(gridIndex) {
        return this.boards[gridIndex].every(cell => cell !== '');
    }

    // Una casella meta è valida per un giocatore se la griglia è sua O in parità
    isMetaCellClaimable(gridIndex, player) {
        const w = this.boardWinners[gridIndex];
        return w === player || w === 'draw';
    }

    // Conta quante linee di 3 griglie il giocatore può rivendicare
    countMetaLines(player) {
        let count = 0;
        for (const [a, b, c] of this.winConditions) {
            if (this.isMetaCellClaimable(a, player)
                && this.isMetaCellClaimable(b, player)
                && this.isMetaCellClaimable(c, player)) {
                count++;
            }
        }
        return count;
    }

    checkGameWin() {
        // RG-07: Vince chi può rivendicare più tris (le griglie in parità contano per entrambi)
        const xLines = this.countMetaLines('X');
        const oLines = this.countMetaLines('O');
        if (xLines > oLines) return 'X';
        if (oLines > xLines) return 'O';
        return null;
    }

    isGameDraw() {
        // RG-08: Tutte le griglie decise e nessuno ha tre in fila
        return this.boardWinners.every(winner => winner !== null) && !this.checkGameWin();
    }

    updateStatus() {
        const playerLabel = this.gameMode === 'training' && this.currentPlayer === this.botPlayer
            ? 'Bot'
            : `giocatore ${this.currentPlayer}`;
        this.statusDisplay.textContent = `Turno del ${playerLabel}`;
        this.activeGridDisplay.textContent = this.activeGrid !== null
            ? `Griglia attiva: ${this.activeGrid + 1}`
            : 'Griglia attiva: Tutte';
    }

    updateScore() {
        this.scoreX.textContent = this.scores.X;
        this.scoreO.textContent = this.scores.O;
    }

    // RL-03: Annulla l'ultima mossa
    undoMove() {
        if (this.moveHistory.length === 0 || !this.gameActive) return;

        do {
            const lastState = this.moveHistory.pop();
            this.boards = lastState.boards;
            this.boardWinners = lastState.boardWinners;
            this.currentPlayer = lastState.currentPlayer;
            this.activeGrid = lastState.activeGrid;
            // In allenamento salta anche le mosse del bot, tornando al turno umano
        } while (this.gameMode === 'training' && this.currentPlayer === this.botPlayer && this.moveHistory.length > 0);

        this.updateStatus();
        this.updateBackgroundForTurn();
        this.resetTimer();
        this.updateBoard();
        this.maybeBotMove();
    }

    // Ricomincia la partita
    restartGame() {
        this.stopTimer();
        this.gamePage.style.display = 'none';

        if (this.coinEnabled) {
            this.flipCoin();
        } else {
            // Default: X inizia
            this.currentPlayer = 'X';
            this.startGame();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new UltimateTrisGame();
});
