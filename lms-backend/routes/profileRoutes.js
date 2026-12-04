/**
 * 個人資料路由 (Profile Routes)
 * GET    /api/profile/:id        - 查看使用者資料
 * PUT    /api/profile/:id        - 更新使用者資料
 * PUT    /api/profile/:id/password - 修改密碼
 * GET    /api/profile            - 取得所有使用者 (admin only)
 * DELETE /api/profile/:id        - 刪除使用者 (admin only)
 */
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, logLogin } = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

/**
 * @route   GET /api/profile
 * @desc    取得所有使用者列表 (管理員專用)
 * @access  Private (需要 admin 角色)
 */
router.get('/', protect, roleCheck('admin', 'manager'), async (req, res) => {
  try {
    const { page = 1, limit = 10, role, search } = req.query;
    
    // 建構查詢條件
    let query = {};
    if (role) query.role = role;
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    // 執行查詢 (排除密碼欄位)
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // 取得總數
    const total = await User.countDocuments(query);

    res.json({
      success: true,
      data: users,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error retrieving user list:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

/**
 * @route   GET /api/profile/:id
 * @desc    查看指定使用者資料
 * @access  Private (需要登入)
 */
router.get('/:id', protect, async (req, res) => {
  try {
    // 驗證 ObjectId 格式
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }

    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Error fetching user information:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

/**
 * @route   PUT /api/profile/:id
 * @desc    更新使用者資料
 * @access  Private (只能更新自己的資料，admin 可更新任意)
 */
router.put('/:id', protect, async (req, res) => {
  try {
    // 權限檢查：一般使用者只能更新自己
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this user\'s information'
      });
    }

    // 允許更新的欄位
    const allowedUpdates = ['profile', 'email', 'username'];
    const updates = {};
    
    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    // 更新使用者
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Invalid input data',
        errors: messages
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

/**
 * @route   PUT /api/profile/:id/password
 * @desc    修改密碼
 * @access  Private (只能修改自己的密碼)
 */
router.put('/:id/password', protect, async (req, res) => {
  try {
    // 權限檢查
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this user\'s password'
      });
    }

    const { currentPassword, newPassword } = req.body;

    if (!newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a new password'
      });
    }

    // 查找使用者 (包含密碼)
    const user = await User.findById(req.params.id).select('+password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // 如果不是管理員，需要驗證當前密碼
    if (req.user.role !== 'admin') {
      if (!currentPassword) {
        return res.status(400).json({
          success: false,
          message: 'Please enter your current password'
        });
      }
      
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid current password'
        });
      }
    }

    // 更新密碼 (pre-save middleware 會自動雜湊)
    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    console.error('Error updating password:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

/**
 * @route   DELETE /api/profile/:id
 * @desc    刪除使用者 (管理員專用)
 * @access  Private (需要 admin 角色)
 */
router.delete('/:id', protect, roleCheck('admin'), async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
