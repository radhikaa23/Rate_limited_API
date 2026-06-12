import fs from 'node:fs/promises';
import path from 'node:path';

const logFilePath = path.join(process.cwd(), 'logs', 'task_log.txt');

export const appendLogLine = async (logMessage) => {
  await fs.mkdir(path.dirname(logFilePath), { recursive: true });
  await fs.appendFile(logFilePath, `${logMessage}\n`, 'utf8');
};
