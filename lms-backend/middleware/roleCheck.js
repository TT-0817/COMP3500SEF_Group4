/**
 * 角色權限檢查中間件
 * 檢查登入使用者是否具有指定角色
 */

/**
 * 角色驗證工廠函數
 * @param {string[]} allowedRoles - 允許的角色陣列
 * @returns {Function} Express 中間件函數
 */
const roleCheck = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Please log in first'
      });
    }

    // 檢查使用者角色是否在允許列表中
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action'
      });
    }

    next();
  };
};

module.exports = roleCheck;
