const fs = require('fs');
const path = require('path');

const { randomUUID } = require('crypto');

const isVercel = process.env.VERCEL === '1';
const DATA_FILE = isVercel
  ? path.join('/tmp', 'database-finpro.json')
  : path.join(__dirname, 'database-finpro.json');

// storage key
const STORAGE_KEY = process.env.STORAGE_KEY || 'hitlab:group3:database';
const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const isCloudConfigured = Boolean(UPSTASH_URL && UPSTASH_TOKEN);

// --- Helper Lokal (Fallback jika offline / env Upstash belum diisi) ---
function readLocal(defaultData = []) {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultData, null, 2), 'utf-8');
    return [...defaultData];
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return JSON.parse(raw);
}

function writeLocal(list) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2), 'utf-8');
}

// --- Helper Cloud (Upstash Redis REST API untuk Persistensi Vercel) ---
async function readCloud(defaultData = []) {
  const res = await fetch(`${UPSTASH_URL}/get/${encodeURIComponent(STORAGE_KEY)}`, {
    headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` }
  });
  if (!res.ok) throw new Error(`Gagal baca cloud storage (HTTP ${res.status})`);
  const data = await res.json();

  if (data.result === null || data.result === undefined) {
    await writeCloud(defaultData);
    return [...defaultData];
  }
  
  let result = data.result;

  if (typeof result === 'string') {
    try {
      result = JSON.parse(result);
    } catch (err) {
      console.error('Gagal parse data cloud storage:', err);
      throw new Error('Format data cloud storage tidak valid');
    }
  }

  if (typeof result === 'string') {
    try {
      result = JSON.parse(result);
    } catch (err) {
      console.error('Gagal parse data cloud storage:', err);
      throw new Error('Format data cloud storage tidak valid');
    }
  }

  if (!Array.isArray(result)) {
    throw new Error('Data cloud storage bukan array');
  }

  return result;
}

async function writeCloud(list) {
  const res = await fetch(`${UPSTASH_URL}/set/${encodeURIComponent(STORAGE_KEY)}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${UPSTASH_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(list)
  });
  if (!res.ok) throw new Error(`Gagal simpan ke cloud storage (HTTP ${res.status})`);
}

// --- API Publik (Sama persis dengan versi lama) ---
async function getAll(defaultData = []) {
  return isCloudConfigured ? await readCloud(defaultData) : readLocal(defaultData);
}

async function create(item) {
  const list = await getAll();
  const newItem = {
    ...item,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };
  list.push(newItem);
  isCloudConfigured ? await writeCloud(list) : writeLocal(list);
  return newItem;
}

async function update(id, updatedFields) {
    const list = await getAll();
    const index = list.findIndex((item) => item.id === id);

    if (index === -1) return null;

    const safeFields = { ...updatedFields };

    delete safeFields.id;
    delete safeFields.createdAt;
    delete safeFields.updatedAt;

    list[index] = {
        ...list[index],
        ...safeFields,
        updatedAt: new Date().toISOString()
    };

    isCloudConfigured ? await writeCloud(list) : writeLocal(list);

    return list[index];
}

async function remove(id) {
  const list = await getAll();
  const filtered = list.filter((item) => item.id !== id);
  if (filtered.length === list.length) return false;

  isCloudConfigured ? await writeCloud(filtered) : writeLocal(filtered);
  return true;
}

module.exports = { getAll, create, update, remove };