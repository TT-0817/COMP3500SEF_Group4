/**
 * MongoDB 資料庫連接模組
 */
const mongoose = require('mongoose');
const config = require('../config');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(config.mongoURI);
    console.log(`MongoDB Connection successful: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection failed: ${error.message}`);
    process.exit(1); // 連接失敗時終止程式
  }
};

module.exports = connectDB;
