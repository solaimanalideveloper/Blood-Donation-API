import type { RequestHandler } from "express";
import { initializeDatabase } from "../config/database.ts";

const databaseReady: RequestHandler = async (_req, _res, next) => {
  await initializeDatabase();
  next();
};

export default databaseReady;
