import { initializeDatabase } from "../config/database.js";
const databaseReady = async (_req, _res, next) => {
    await initializeDatabase();
    next();
};
export default databaseReady;
