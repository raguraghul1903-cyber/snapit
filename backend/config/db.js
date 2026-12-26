const mongoose = require('mongoose');

const dbState = {
  connected: false,
  mode: 'initializing',
  message: 'Initializing database connection...',
};

const isPlaceholderUri = (uri) => {
  if (!uri || !uri.trim()) return true;
  return uri.includes('YOUR_PASSWORD') || uri.includes('<password>') || uri.includes('YOUR_MONGO_URI');
};

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  const allowFallback = String(process.env.ENABLE_DEV_FALLBACK ?? 'true').toLowerCase() !== 'false';

  if (isPlaceholderUri(uri)) {
    if (allowFallback) {
      dbState.connected = false;
      dbState.mode = 'local-dev-fallback';
      dbState.message = 'MONGO_URI uses a placeholder password. Running with local dev JSON store (backend/data/dev-store.json).';
      console.warn(`[DB] ${dbState.message}`);
      console.warn('[DB] Replace YOUR_PASSWORD in backend/.env to connect to MongoDB Atlas.');
      return dbState;
    }
    throw new Error('MONGO_URI is not configured. Set a valid MongoDB connection string in backend/.env.');
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 6000 });
    dbState.connected = true;
    dbState.mode = 'mongodb';
    dbState.message = 'Connected to MongoDB Atlas successfully.';
    console.log('[DB] MongoDB Connected Successfully!');

    mongoose.connection.on('disconnected', () => {
      dbState.connected = false;
      dbState.mode = allowFallback ? 'local-dev-fallback' : 'disconnected';
      dbState.message = 'MongoDB connection lost.';
      console.warn('[DB] MongoDB disconnected.');
    });

    return dbState;
  } catch (error) {
    if (allowFallback) {
      dbState.connected = false;
      dbState.mode = 'local-dev-fallback';
      dbState.message = `MongoDB connection failed (${error.message}). Falling back to local dev JSON store.`;
      console.warn(`[DB] ${dbState.message}`);
      return dbState;
    }
    console.error('[DB] MongoDB Connection Error:', error.message);
    process.exit(1);
  }
};

const getDbState = () => ({ ...dbState });

module.exports = { connectDB, getDbState };
