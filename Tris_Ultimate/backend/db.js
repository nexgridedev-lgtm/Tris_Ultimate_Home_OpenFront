const path = require('path');
const fs = require('fs');

// Utenti e statistiche usano Postgres (es. Neon) quando DATABASE_URL e' impostata,
// altrimenti SQLite locale in backend/data/stats.db.
const usePostgres = !!process.env.DATABASE_URL;
const DATA_DIR = path.join(__dirname, 'data');
const USERS_JSON_FILE = path.join(DATA_DIR, 'users.json');

const emptyStats = () => ({ wins: 0, losses: 0, draws: 0, botWins: 0, botLosses: 0, botDraws: 0 });

let sqliteDb = null;
let pgPool = null;

const TOTAL_COLUMN = { win: 'wins', loss: 'losses', draw: 'draws' };
const BOT_COLUMN = { win: 'bot_wins', loss: 'bot_losses', draw: 'bot_draws' };

const STATS_SCHEMA_SQLITE = `
    CREATE TABLE IF NOT EXISTS stats (
        username   TEXT PRIMARY KEY,
        wins       INTEGER NOT NULL DEFAULT 0,
        losses     INTEGER NOT NULL DEFAULT 0,
        draws      INTEGER NOT NULL DEFAULT 0,
        bot_wins   INTEGER NOT NULL DEFAULT 0,
        bot_losses INTEGER NOT NULL DEFAULT 0,
        bot_draws  INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS users (
        username   TEXT PRIMARY KEY,
        salt       TEXT NOT NULL,
        hash       TEXT NOT NULL,
        created_at TEXT NOT NULL
    )
`;

const STATS_SCHEMA_PG = `
    CREATE TABLE IF NOT EXISTS stats (
        username   TEXT PRIMARY KEY,
        wins       INTEGER NOT NULL DEFAULT 0,
        losses     INTEGER NOT NULL DEFAULT 0,
        draws      INTEGER NOT NULL DEFAULT 0,
        bot_wins   INTEGER NOT NULL DEFAULT 0,
        bot_losses INTEGER NOT NULL DEFAULT 0,
        bot_draws  INTEGER NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS users (
        username   TEXT PRIMARY KEY,
        salt       TEXT NOT NULL,
        hash       TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
`;

function initSqlite() {
    const { DatabaseSync } = require('node:sqlite');
    fs.mkdirSync(DATA_DIR, { recursive: true });
    sqliteDb = new DatabaseSync(path.join(DATA_DIR, 'stats.db'));
    sqliteDb.exec(STATS_SCHEMA_SQLITE);
}

async function initPostgres() {
    const { Pool } = require('pg');
    pgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false },
        max: 5
    });
    await pgPool.query(STATS_SCHEMA_PG);
}

// Importa una tantum gli utenti da users.json (vecchio formato) nel DB
async function migrateUsersJson() {
    let raw;
    try {
        raw = JSON.parse(fs.readFileSync(USERS_JSON_FILE, 'utf8'));
    } catch (err) {
        return;
    }
    const entries = Object.entries(raw);
    if (entries.length === 0) return;

    if (usePostgres) {
        for (const [username, u] of entries) {
            await pgPool.query(
                `INSERT INTO users (username, salt, hash, created_at)
                 VALUES ($1, $2, $3, $4)
                 ON CONFLICT (username) DO NOTHING`,
                [username, u.salt, u.hash, u.createdAt || new Date().toISOString()]
            );
        }
    } else {
        const stmt = sqliteDb.prepare(
            `INSERT INTO users (username, salt, hash, created_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(username) DO NOTHING`
        );
        for (const [username, u] of entries) {
            stmt.run(username, u.salt, u.hash, u.createdAt || new Date().toISOString());
        }
    }
    console.log(`Migrazione completata: ${entries.length} utenti importati da users.json`);
}

function rowToStats(row) {
    if (!row) return emptyStats();
    return {
        wins: row.wins,
        losses: row.losses,
        draws: row.draws,
        botWins: row.bot_wins,
        botLosses: row.bot_losses,
        botDraws: row.bot_draws
    };
}

function rowToUser(row) {
    if (!row) return null;
    return {
        username: row.username,
        salt: row.salt,
        hash: row.hash,
        createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at
    };
}

async function getStats(username) {
    if (usePostgres) {
        const { rows } = await pgPool.query('SELECT * FROM stats WHERE username = $1', [username]);
        return rowToStats(rows[0]);
    }
    const row = sqliteDb.prepare('SELECT * FROM stats WHERE username = ?').get(username);
    return rowToStats(row);
}

async function findUser(username) {
    if (usePostgres) {
        const { rows } = await pgPool.query('SELECT * FROM users WHERE username = $1', [username]);
        return rowToUser(rows[0]);
    }
    const row = sqliteDb.prepare('SELECT * FROM users WHERE username = ?').get(username);
    return rowToUser(row);
}

async function createUser(username, salt, hash) {
    const createdAt = new Date().toISOString();
    if (usePostgres) {
        await pgPool.query(
            'INSERT INTO users (username, salt, hash, created_at) VALUES ($1, $2, $3, $4)',
            [username, salt, hash, createdAt]
        );
    } else {
        sqliteDb.prepare(
            'INSERT INTO users (username, salt, hash, created_at) VALUES (?, ?, ?, ?)'
        ).run(username, salt, hash, createdAt);
    }
    return { username, salt, hash, createdAt };
}

// result: 'win' | 'loss' | 'draw'; mode: 'classic' | 'training'
async function recordResult(username, result, mode) {
    const totalColumn = TOTAL_COLUMN[result];
    const botColumn = BOT_COLUMN[result];
    const vsBot = mode === 'training';

    if (usePostgres) {
        if (vsBot) {
            await pgPool.query(
                `INSERT INTO stats (username, ${totalColumn}, ${botColumn})
                 VALUES ($1, 1, 1)
                 ON CONFLICT (username) DO UPDATE SET
                    ${totalColumn} = stats.${totalColumn} + 1,
                    ${botColumn} = stats.${botColumn} + 1,
                    updated_at = now()`,
                [username]
            );
        } else {
            await pgPool.query(
                `INSERT INTO stats (username, ${totalColumn})
                 VALUES ($1, 1)
                 ON CONFLICT (username) DO UPDATE SET
                    ${totalColumn} = stats.${totalColumn} + 1,
                    updated_at = now()`,
                [username]
            );
        }
        return;
    }

    if (vsBot) {
        sqliteDb.prepare(`
            INSERT INTO stats (username, ${totalColumn}, ${botColumn})
            VALUES (?, 1, 1)
            ON CONFLICT(username) DO UPDATE SET
                ${totalColumn} = ${totalColumn} + 1,
                ${botColumn} = ${botColumn} + 1,
                updated_at = datetime('now')
        `).run(username);
    } else {
        sqliteDb.prepare(`
            INSERT INTO stats (username, ${totalColumn})
            VALUES (?, 1)
            ON CONFLICT(username) DO UPDATE SET
                ${totalColumn} = ${totalColumn} + 1,
                updated_at = datetime('now')
        `).run(username);
    }
}

async function init() {
    if (usePostgres) {
        await initPostgres();
        console.log('Database: PostgreSQL (DATABASE_URL) — utenti e statistiche');
    } else {
        initSqlite();
        console.log('Database: SQLite locale (backend/data/stats.db) — utenti e statistiche');
    }
    await migrateUsersJson();
}

module.exports = { init, getStats, recordResult, findUser, createUser, usingPostgres: usePostgres };
