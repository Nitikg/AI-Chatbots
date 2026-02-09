const Redis = require("ioredis");

const inMemory = new Map();
const ttlMs = 1000 * 60 * 20;

function getRedisClient() {
  if (!process.env.REDIS_URL) {
    return null;
  }
  return new Redis(process.env.REDIS_URL);
}

const redis = getRedisClient();

async function getState(key) {
  if (redis) {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  }
  const entry = inMemory.get(key);
  if (!entry) {
    return null;
  }
  if (Date.now() > entry.expiresAt) {
    inMemory.delete(key);
    return null;
  }
  return entry.value;
}

async function setState(key, value) {
  if (redis) {
    await redis.set(key, JSON.stringify(value), "EX", 60 * 20);
    return;
  }
  inMemory.set(key, { value, expiresAt: Date.now() + ttlMs });
}

async function clearState(key) {
  if (redis) {
    await redis.del(key);
    return;
  }
  inMemory.delete(key);
}

module.exports = {
  getState,
  setState,
  clearState,
};
