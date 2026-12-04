/**
 * 認證路由 (Authentication Routes)
 * POST /api/auth/register  - 使用者註冊
 * POST /api/auth/login     - 使用者登入
 * GET  /api/auth/me        - 取得當前使用者資訊
 */
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, logLogin } = require('../middleware/auth');

/**
 * @route   POST /api/auth/register
 * @desc    註冊新使用者
 * @access  Public
 */
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    // 基本驗證
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields (username, email, password)'
      });
    }

    // 檢查電子郵件是否已存在
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'This email is already registered'
      });
    }

    // 檢查使用者名稱是否已存在
    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(400).json({
        success: false,
        message: 'This username is already in use'
      });
    }

    // 建立新使用者 (password 會被 pre-save middleware 自動雜湊)
    const newUser = await User.create({
      username,
      email,
      password,
      role: role || 'customer' // 預設角色為 customer
    });

    // 生成 JWT Token
    const token = newUser.generateAuthToken();

    // 回傳使用者資訊 (不含密碼) 和 Token
    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user: {
          id: newUser._id,
          username: newUser.username,
          email: newUser.email,
          role: newUser.role,
          profile: newUser.profile
        },
        token
      }
    });
  } catch (error) {
    // 處理 Mongoose 驗證錯誤
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Invalid input data',
        errors: messages
      });
    }
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error, please try again later'
    });
  }
});

/**
 * @route   POST /api/auth/login
 * @desc    使用者登入
 * @access  Public
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // 基本驗證
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter both email and password'
      });
    }

    // 查找使用者 (使用自訂方法包含密碼欄位)
    const user = await User.findByEmail(email);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // 驗證密碼
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // 檢查帳戶是否被停用
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been disabled, please contact the administrator'
      });
    }

    // 生成 Token 並更新最後登入時間
    const token = user.generateAuthToken();
    await user.updateLastLogin();

    // 回傳成功回應
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          profile: user.profile,
          lastLogin: user.lastLogin
        },
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error, please try again later'
    });
  }
});

/**
 * @route   GET /api/auth/me
 * @desc    取得當前登入使用者資訊
 * @access  Private (需要登入)
 */
router.get('/me', protect, async (req, res) => {
  try {
    // req.user 已由 protect 中間件附加
    res.json({
      success: true,
      data: req.user
    });
  } catch (error) {
    console.error('Error fetching user information:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
