/**
 * LMS 後端伺服器入口
 * 使用 Express.js 建立 RESTful API
 */
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');
const config = require('./config');
const path = require('path');

// 建立 Express 應用程式
const app = express();

// 中間件設定
app.use(cors()); // 允許跨域請求 (前端開發用)
app.use(express.json()); // 解析 JSON 請求主體
app.use(express.urlencoded({ extended: true })); // 解析 URL 編碼資料
app.use(express.static(path.join(__dirname, '../lms-frontend')));

// 路由導入
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const freightOrderRoutes = require('./routes/freightOrderRoutes'); // 👈 在這裡統一引入
const inventoryRoutes = require('./routes/inventoryRoutes'); // 👈 在這裡統一引入
const scheduleRoutes = require('./routes/scheduleRoutes');   
const trackingRoutes = require('./routes/trackingRoutes');   
const reportRoutes = require('./routes/reportRoutes');       

// 註冊路由
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/freight-orders', freightOrderRoutes); // 👈 移到了 app.listen 之前
app.use('/api/inventory', inventoryRoutes); // 👈 移到了 app.listen 之前
app.use('/api/schedules', scheduleRoutes);                   
app.use('/api/tracking', trackingRoutes);                    
app.use('/api/reports', reportRoutes);

// 健康檢查端點
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'LMS Backend is running' });
});

// 錯誤處理中間件
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Server internal error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 連接 MongoDB
connectDB();

// 啟動伺服器 (必須放在所有路由註冊的最後)
app.listen(config.port, () => {
  console.log(`Server is running on http://localhost:${config.port}`);
});

module.exports = app;