import { createApp } from '../app.js';
import { connectDatabase } from '../services/database.js';

let appPromise;

const getApp = async () => {
  if (!appPromise) {
    appPromise = connectDatabase().then(() => createApp());
  }

  return appPromise;
};

export default async function handler(req, res) {
  const app = await getApp();
  return app(req, res);
}
