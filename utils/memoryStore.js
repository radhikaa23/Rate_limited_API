class MemoryStore {
  constructor() {
    this.values = new Map();
    this.expiries = new Map();
  }

  cleanupKey(key) {
    const expiresAt = this.expiries.get(key);
    if (expiresAt && expiresAt <= Date.now()) {
      this.values.delete(key);
      this.expiries.delete(key);
    }
  }

  cleanupAll() {
    for (const key of this.expiries.keys()) {
      this.cleanupKey(key);
    }
  }

  getList(key) {
    this.cleanupKey(key);
    const existing = this.values.get(key);
    if (Array.isArray(existing)) {
      return existing;
    }

    const next = [];
    this.values.set(key, next);
    return next;
  }

  getSortedSet(key) {
    this.cleanupKey(key);
    const existing = this.values.get(key);
    if (existing instanceof Map) {
      return existing;
    }

    const next = new Map();
    this.values.set(key, next);
    return next;
  }

  async ping() {
    this.cleanupAll();
    return 'PONG';
  }

  async quit() {
    return 'OK';
  }

  async zcount(key, min, max) {
    const entries = this.getSortedSet(key);
    let count = 0;

    for (const score of entries.values()) {
      if (score >= Number(min) && score <= Number(max)) {
        count += 1;
      }
    }

    return count;
  }

  async eval(_script, _keyCount, key, now, secondLimit, minuteLimit, member) {
    const currentTime = Number(now);
    const perSecond = Number(secondLimit);
    const perMinute = Number(minuteLimit);
    const entries = this.getSortedSet(key);
    const oneSecondAgo = currentTime - 1000;
    const oneMinuteAgo = currentTime - 60000;

    for (const [entryMember, score] of entries.entries()) {
      if (score <= oneMinuteAgo) {
        entries.delete(entryMember);
      }
    }

    let tasksLastSecond = 0;
    let tasksLastMinute = 0;

    for (const score of entries.values()) {
      if (score >= oneSecondAgo && score <= currentTime) {
        tasksLastSecond += 1;
      }

      if (score >= oneMinuteAgo && score <= currentTime) {
        tasksLastMinute += 1;
      }
    }

    if (tasksLastSecond >= perSecond || tasksLastMinute >= perMinute) {
      return [0, tasksLastSecond, tasksLastMinute];
    }

    entries.set(member, currentTime);
    this.expiries.set(key, Date.now() + 61000);

    return [1, tasksLastSecond + 1, tasksLastMinute + 1];
  }

  async rpush(key, value) {
    const list = this.getList(key);
    list.push(value);
    return list.length;
  }

  async lpush(key, value) {
    const list = this.getList(key);
    list.unshift(value);
    return list.length;
  }

  async lpop(key) {
    const list = this.getList(key);
    return list.length ? list.shift() : null;
  }

  async lindex(key, index) {
    const list = this.getList(key);
    return list[Number(index)] ?? null;
  }

  async lrange(key, start, stop) {
    const list = this.getList(key);
    const normalizedStop = Number(stop) === -1 ? list.length - 1 : Number(stop);
    return list.slice(Number(start), normalizedStop + 1);
  }

  async llen(key) {
    return this.getList(key).length;
  }

  async set(key, value, exKeyword, ttlSeconds, nxKeyword) {
    this.cleanupKey(key);

    if (nxKeyword === 'NX' && this.values.has(key)) {
      return null;
    }

    this.values.set(key, value);

    if (exKeyword === 'EX') {
      this.expiries.set(key, Date.now() + Number(ttlSeconds) * 1000);
    }

    return 'OK';
  }

  async expire(key, ttlSeconds) {
    if (!this.values.has(key)) {
      return 0;
    }

    this.expiries.set(key, Date.now() + Number(ttlSeconds) * 1000);
    return 1;
  }

  async del(...keys) {
    let deleted = 0;

    for (const key of keys) {
      this.cleanupKey(key);
      if (this.values.delete(key)) {
        deleted += 1;
      }
      this.expiries.delete(key);
    }

    return deleted;
  }
}

let memoryStoreInstance;

export const getMemoryStore = () => {
  if (!memoryStoreInstance) {
    memoryStoreInstance = new MemoryStore();
  }

  return memoryStoreInstance;
};
