/**
 * 應用程式設定檔
 * 載入 .env 環境變數並提供 MongoDB 連線設定
 */
require('dotenv').config();

const config = {
  mongoURI: process.env.MONGO_URI || 'mongodb://localhost:27017/lms',
  jwtSecret: process.env.JWT_SECRET || 'fallback_secret_change_me',
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  port: process.env.PORT || 3000
};

module.exports = config;
