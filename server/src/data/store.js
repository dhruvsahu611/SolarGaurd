const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname);
const DB_FILE = path.join(DATA_DIR, 'db.json');

const DEFAULT_DB = {
  users: [],
  plants: [],
  logs: [],
  bills: [],
};

function readDb() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
    return structuredClone(DEFAULT_DB);
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  const parsed = JSON.parse(raw || '{}');
  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    plants: Array.isArray(parsed.plants) ? parsed.plants : [],
    logs: Array.isArray(parsed.logs) ? parsed.logs : [],
    bills: Array.isArray(parsed.bills) ? parsed.bills : [],
  };
}

function writeDb(nextData) {
  fs.writeFileSync(DB_FILE, JSON.stringify(nextData, null, 2), 'utf8');
}

module.exports = { readDb, writeDb };