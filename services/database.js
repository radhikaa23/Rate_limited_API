import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';

const memoryDb = {
  users: [],
  requestLogs: [],
};

let isConnected = false;
let UserModel;
let RequestLogModel;

const mapUser = (user) => ({
  id: String(user._id ?? user.id),
  name: user.name,
  email: user.email,
  passwordHash: user.passwordHash,
  createdAt: user.createdAt,
});

const mapLog = (log) => ({
  id: String(log._id ?? log.id),
  userId: String(log.userId),
  email: log.email,
  endpoint: log.endpoint,
  method: log.method,
  statusCode: log.statusCode,
  blocked: Boolean(log.blocked),
  queued: Boolean(log.queued),
  remainingSecond: Number(log.remainingSecond ?? 0),
  remainingMinute: Number(log.remainingMinute ?? 0),
  createdAt: new Date(log.createdAt),
});

const ensureModels = () => {
  if (UserModel && RequestLogModel) {
    return;
  }

  const userSchema = new mongoose.Schema(
    {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, unique: true, lowercase: true, trim: true },
      passwordHash: { type: String, required: true },
    },
    { timestamps: { createdAt: true, updatedAt: true } },
  );

  const requestLogSchema = new mongoose.Schema(
    {
      userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
      email: { type: String, required: true },
      endpoint: { type: String, required: true },
      method: { type: String, required: true },
      statusCode: { type: Number, required: true },
      blocked: { type: Boolean, default: false },
      queued: { type: Boolean, default: false },
      remainingSecond: { type: Number, default: 0 },
      remainingMinute: { type: Number, default: 0 },
    },
    { timestamps: { createdAt: true, updatedAt: false } },
  );

  UserModel = mongoose.models.User ?? mongoose.model('User', userSchema);
  RequestLogModel = mongoose.models.RequestLog ?? mongoose.model('RequestLog', requestLogSchema);
};

export const connectDatabase = async () => {
  if (env.databaseMode !== 'mongodb' || isConnected) {
    return;
  }

  await mongoose.connect(env.mongoUri);
  ensureModels();
  isConnected = true;
};

export const disconnectDatabase = async () => {
  if (env.databaseMode === 'mongodb' && isConnected) {
    await mongoose.disconnect();
    isConnected = false;
  }
};

export const createUser = async ({ name, email, passwordHash }) => {
  if (env.databaseMode === 'mongodb') {
    await connectDatabase();
    const user = await UserModel.create({ name, email, passwordHash });
    return mapUser(user);
  }

  const user = {
    id: randomUUID(),
    name,
    email: email.toLowerCase(),
    passwordHash,
    createdAt: new Date(),
  };

  memoryDb.users.push(user);
  return mapUser(user);
};

export const findUserByEmail = async (email) => {
  if (env.databaseMode === 'mongodb') {
    await connectDatabase();
    const user = await UserModel.findOne({ email: email.toLowerCase() }).lean();
    return user ? mapUser(user) : null;
  }

  const user = memoryDb.users.find((entry) => entry.email === email.toLowerCase());
  return user ? mapUser(user) : null;
};

export const findUserById = async (userId) => {
  if (env.databaseMode === 'mongodb') {
    await connectDatabase();
    const user = await UserModel.findById(userId).lean();
    return user ? mapUser(user) : null;
  }

  const user = memoryDb.users.find((entry) => entry.id === userId);
  return user ? mapUser(user) : null;
};

export const createRequestLog = async (log) => {
  if (env.databaseMode === 'mongodb') {
    await connectDatabase();
    const created = await RequestLogModel.create(log);
    return mapLog(created);
  }

  const created = {
    id: randomUUID(),
    ...log,
    createdAt: new Date(),
  };

  memoryDb.requestLogs.push(created);
  return mapLog(created);
};

const getLogsForUser = async (userId) => {
  if (env.databaseMode === 'mongodb') {
    await connectDatabase();
    const logs = await RequestLogModel.find({ userId }).sort({ createdAt: -1 }).lean();
    return logs.map(mapLog);
  }

  return memoryDb.requestLogs
    .filter((log) => log.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(mapLog);
};

const getAllLogs = async () => {
  if (env.databaseMode === 'mongodb') {
    await connectDatabase();
    const logs = await RequestLogModel.find().sort({ createdAt: -1 }).lean();
    return logs.map(mapLog);
  }

  return [...memoryDb.requestLogs]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(mapLog);
};

const groupByHour = (logs) => {
  const buckets = new Map();

  for (let offset = 23; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setMinutes(0, 0, 0);
    date.setHours(date.getHours() - offset);
    const label = `${String(date.getHours()).padStart(2, '0')}:00`;
    buckets.set(label, { hour: label, requests: 0, blocked: 0 });
  }

  for (const log of logs) {
    const date = new Date(log.createdAt);
    const label = `${String(date.getHours()).padStart(2, '0')}:00`;
    if (!buckets.has(label)) {
      continue;
    }
    const bucket = buckets.get(label);
    bucket.requests += 1;
    if (log.blocked) {
      bucket.blocked += 1;
    }
  }

  return [...buckets.values()];
};

const groupBlockedUsers = (logs) =>
  [...logs.filter((entry) => entry.blocked).reduce((map, log) => {
    map.set(log.email, (map.get(log.email) ?? 0) + 1);
    return map;
  }, new Map()).entries()]
    .map(([email, blockedRequests]) => ({ email, blockedRequests }))
    .sort((a, b) => b.blockedRequests - a.blockedRequests)
    .slice(0, 5);

const groupTopEndpoints = (logs) =>
  [...logs.reduce((map, log) => {
    map.set(log.endpoint, (map.get(log.endpoint) ?? 0) + 1);
    return map;
  }, new Map()).entries()]
    .map(([endpoint, count]) => ({ endpoint, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

export const getDashboardData = async (userId) => {
  const userLogs = await getLogsForUser(userId);
  const allLogs = await getAllLogs();

  return {
    summary: {
      totalRequests: userLogs.length,
      blockedRequests: userLogs.filter((log) => log.blocked).length,
      queuedRequests: userLogs.filter((log) => log.queued).length,
      successfulRequests: userLogs.filter((log) => !log.blocked).length,
      remainingTokens: userLogs[0]
        ? {
            second: userLogs[0].remainingSecond,
            minute: userLogs[0].remainingMinute,
          }
        : {
            second: env.rateLimitPerSecond,
            minute: env.rateLimitPerMinute,
          },
    },
    traffic: groupByHour(userLogs),
    blockedUsers: groupBlockedUsers(allLogs),
    topEndpoints: groupTopEndpoints(allLogs),
    apiUsage: userLogs.slice(0, 10),
  };
};
