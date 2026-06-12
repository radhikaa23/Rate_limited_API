import { appendLogLine } from './fileHandle.js';

const write = async (level, message, meta = {}) => {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...meta,
  };

  const serialized = JSON.stringify(entry);

  if (level === 'error') {
    console.error(serialized);
  } else {
    console.log(serialized);
  }

  try {
    await appendLogLine(serialized);
  } catch (error) {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'error',
        message: 'Failed to persist log line',
        error: error.message,
      }),
    );
  }
};

export const logger = {
  info: (message, meta) => write('info', message, meta),
  error: (message, meta) => write('error', message, meta),
};
