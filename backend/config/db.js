const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/teamflow';

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log('MongoDB connected');
  } catch (err) {
    if (uri.includes('mongodb+srv')) {
      console.error('\nMongoDB Atlas connection failed.');
      console.error('Common fixes:');
      console.error('  1. Atlas → Network Access → Add IP Address → Allow Access from Anywhere');
      console.error('  2. Or use local MongoDB in backend/.env:');
      console.error('     MONGODB_URI=mongodb://127.0.0.1:27017/teamflow\n');
    }
    throw err;
  }
};

module.exports = connectDB;
