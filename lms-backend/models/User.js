/**
 * 使用者模型 (User Model)
 * 定義使用者資料結構、密碼雜湊、JWT Token 生成等邏輯
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');

// 使用者 Schema 定義
const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Please enter a username'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters long'],
    maxlength: [30, 'Username cannot exceed 30 characters']
  },
  email: {
    type: String,
    required: [true, 'Please enter an email address'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
  },
  password: {
    type: String,
    required: [true, 'Please enter a password'],
    minlength: [6, 'Password must be at least 6 characters long'],
    select: false // 查詢時預設不返回密碼欄位
  },
  role: {
    type: String,
    enum: ['admin', 'manager', 'staff', 'customer'],
    default: 'customer'
  },
  profile: {
    firstName: String,
    lastName: String,
    phone: String,
    address: String,
    avatar: String
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  }
}, {
  timestamps: true // 自動管理 createdAt 和 updatedAt
});

// ===== 文件中間件 (Document Middleware) =====

// 密碼雜湊中間件：儲存前自動雜湊密碼
userSchema.pre('save', async function(next) {
  // 僅當密碼有被修改時才雜湊
  if (!this.isModified('password')) {
    return next();
  }
  
  try {
    // 產生 salt 並雜湊密碼
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// ===== 實例方法 (Instance Methods) =====

/**
 * 驗證密碼
 * @param {string} plainPassword - 明文密碼
 * @returns {Promise<boolean>} 驗證結果
 */
userSchema.methods.comparePassword = async function(plainPassword) {
  return await bcrypt.compare(plainPassword, this.password);
};

/**
 * 生成 JWT Token
 * @returns {string} JWT Token
 */
userSchema.methods.generateAuthToken = function() {
  return jwt.sign(
    { 
      id: this._id, 
      username: this.username, 
      role: this.role 
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpire }
  );
};

/**
 * 更新最後登入時間
 */
userSchema.methods.updateLastLogin = async function() {
  this.lastLogin = new Date();
  await this.save();
};

// ===== 靜態方法 (Static Methods) =====

/**
 * 根據電子郵件查找使用者
 * @param {string} email - 電子郵件地址
 * @returns {Promise<Object>} 使用者物件
 */
userSchema.statics.findByEmail = async function(email) {
  return await this.findOne({ email }).select('+password');
};

/**
 * 根據使用者名稱查找使用者
 * @param {string} username - 使用者名稱
 * @returns {Promise<Object>} 使用者物件
 */
userSchema.statics.findByUsername = async function(username) {
  return await this.findOne({ username }).select('+password');
};

// 建立 Model
const User = mongoose.model('User', userSchema);

module.exports = User;
