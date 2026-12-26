import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.warn('MongoDB connection skipped: MONGO_URI is not configured in .env');
    return false;
  }

  try {
    await mongoose.connect(uri);
    console.log('MongoDB Atlas connected successfully');
    return true;
  } catch (error) {
    console.error('MongoDB Atlas connection failed:', error.message);
    return false;
  }
}
