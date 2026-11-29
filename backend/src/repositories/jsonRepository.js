import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const dataDir = path.resolve(process.env.DATA_DIR || path.resolve(here, '../../data'));

const documentNamePattern = /^[a-z0-9-]+\.json$/i;

export function createJsonRepository(directory) {
  fs.mkdirSync(directory, { recursive: true });
  const database = new DatabaseSync(path.join(directory, 'store.sqlite'));
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = FULL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS json_documents (
      name TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  const insertDocument = database.prepare(
    'INSERT OR IGNORE INTO json_documents (name, payload, updated_at) VALUES (?, ?, ?)'
  );
  const readDocument = database.prepare('SELECT payload FROM json_documents WHERE name = ?');
  const writeDocument = database.prepare(`
    INSERT INTO json_documents (name, payload, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(name) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at
  `);

  function transaction(callback) {
    database.exec('BEGIN IMMEDIATE');
    try {
      const result = callback();
      database.exec('COMMIT');
      return result;
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
  }

  transaction(() => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (!entry.isFile() || !documentNamePattern.test(entry.name)) continue;
      const file = path.join(directory, entry.name);
      let payload;
      try {
        payload = JSON.parse(fs.readFileSync(file, 'utf8'));
      } catch (error) {
        throw new Error(`Could not migrate ${entry.name}; the original file was left untouched.`, { cause: error });
      }
      insertDocument.run(entry.name, JSON.stringify(payload), new Date().toISOString());
    }
  });

  function assertDocumentName(name) {
    if (!documentNamePattern.test(name)) throw new TypeError('Invalid data document name');
  }

  async function readJson(name, initial = []) {
    assertDocumentName(name);
    const stored = readDocument.get(name);
    if (stored) return JSON.parse(stored.payload);
    insertDocument.run(name, JSON.stringify(initial), new Date().toISOString());
    return initial;
  }

  async function writeJson(name, value) {
    assertDocumentName(name);
    writeDocument.run(name, JSON.stringify(value), new Date().toISOString());
  }

  function transactJson(names, update) {
    const uniqueNames = [...new Set(names)];
    uniqueNames.forEach(assertDocumentName);
    return transaction(() => {
      const documents = {};
      for (const name of uniqueNames) {
        const stored = readDocument.get(name);
        if (stored) documents[name] = JSON.parse(stored.payload);
        else {
          documents[name] = [];
          insertDocument.run(name, '[]', new Date().toISOString());
        }
      }
      const { result, documents: changed = {} } = update(documents) || {};
      for (const [name, value] of Object.entries(changed)) {
        if (!uniqueNames.includes(name)) throw new TypeError(`Undeclared transaction document: ${name}`);
        writeDocument.run(name, JSON.stringify(value), new Date().toISOString());
      }
      return result;
    });
  }

  async function seedIfEmpty(name, seed) {
    return transactJson([name], documents => {
      const existing = documents[name];
      if (Array.isArray(existing) && existing.length === 0) {
        return { result: seed, documents: { [name]: seed } };
      }
      return { result: existing };
    });
  }

  return { readJson, writeJson, transactJson, seedIfEmpty, close: () => database.close() };
}

const repository = createJsonRepository(dataDir);
export const { readJson, writeJson, transactJson, seedIfEmpty } = repository;
export const closeRepository = repository.close;
