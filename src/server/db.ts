import { mongoDb } from './mongoDb.js';

export const db = mongoDb;
export const initializeDatabase = () => mongoDb.ready;
