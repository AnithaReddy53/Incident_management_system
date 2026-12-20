import mongoose from 'mongoose';

export async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MongoDB connection failed: MONGODB_URI is not configured.');
  }

  try {
    const connection = await mongoose.connect(process.env.MONGODB_URI, {
      dbName: 'fixo_dot_com',
    });
    console.log(`MongoDB connected successfully (database: ${connection.connection.name}).`);
    return connection;
  } catch {
    throw new Error(
      'MongoDB connection failed. Check the Atlas URI, IP access list, and database user credentials.',
    );
  }
}
