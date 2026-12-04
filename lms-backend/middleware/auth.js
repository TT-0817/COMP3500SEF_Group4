/**
 * JWT 認證中間件
 * 驗證請求中的 JWT Token 並附加使用者資訊到 req.user
 */
const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * 保護路由中間件
 * 需要登入才能存取的路由在此中間件之後定義
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // 從 Header 的 Authorization 欄位取得 Token
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    // 也支援從 Cookie 讀取 (選用)
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    // 如果沒有 Token，回傳 401
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'You do not have permission to access this resource, please log in first'
      });
    }

    try {
      // 驗證 Token 並解碼
      const decoded = jwt.verify(token, process.env.JWT_SECRET || require('../config').jwtSecret);
      
      // 根據 ID 查找使用者 (排除密碼欄位)
      req.user = await User.findById(decoded.id).select('-password');
      
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'User not found'
        });
      }

      // 檢查使用者是否被停用
      if (!req.user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'This account has been disabled, please contact the administrator'
        });
      }

      next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token has expired, please log in again'
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Token verification failed'
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * 記錄登入日誌中間件 (選用)
 * 每次成功登入時更新 lastLogin 時間
 */
const logLogin = async (req, res, next) => {
  try {
    if (req.user) {
      await req.user.updateLastLogin();
    }
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { protect, logLogin };
