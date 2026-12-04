/**
 * API 請求封裝模組
 * 提供統一的 HTTP 請求方法，自動處理 Token 附加和錯誤回應
 */

const API_BASE = 'http://localhost:3000/api';

/**
 * 取得儲存於 localStorage 的 JWT Token
 */
function getToken() {
  return localStorage.getItem('token');
}

/**
 * 儲存 Token 到 localStorage
 */
function saveToken(token) {
  localStorage.setItem('token', token);
}

/**
 * 移除 Token (登出時呼叫)
 */
function removeToken() {
  localStorage.removeItem('token');
}

/**
 * 通用請求函數
 * @param {string} endpoint - API 端點路徑
 * @param {object} options - fetch 選項
 * @returns {Promise<object>} 解析後的 JSON 資料
 */
async function request(endpoint, options = {}) {
  // 設定預設選項
  const config = {
    headers: {
      'Content-Type': 'application/json'
    },
    ...options
  };

  // 如果有 Token 則附加到 Header
  const token = getToken();
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  // 發送請求
  const response = await fetch(`${API_BASE}${endpoint}`, config);
  const data = await response.json();

  // 處理錯誤回應
  if (!response.ok) {
    // 401 未授權 - 自動登出
    if (response.status === 401) {
      removeToken();
      window.location.href = 'index.html';
      throw new Error('Login has expired, please log in again');
    }
    throw new Error(data.message || 'Request failed');
  }

  return data;
}

/**
 * GET 請求
 */
function get(endpoint) {
  return request(endpoint, { method: 'GET' });
}

/**
 * POST 請求
 */
function post(endpoint, body) {
  return request(endpoint, {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

/**
 * PUT 請求
 */
function put(endpoint, body) {
  return request(endpoint, {
    method: 'PUT',
    body: JSON.stringify(body)
  });
}

/**
 * DELETE 請求
 */
function deleteRequest(endpoint) {
  return request(endpoint, { method: 'DELETE' });
}

/**
 * 檢查使用者是否已登入
 */
function isAuthenticated() {
  return !!getToken();
}
/**
 * PATCH 請求
 */
function patch(endpoint, body) {
  return request(endpoint, {
    method: 'PATCH',
    body: JSON.stringify(body)
  });
}

/**
 * 需要登入時的重導函數
 */
function requireAuth() {
  if (!isAuthenticated()) {
    window.location.href = 'index.html';
    return false;
  }
  return true;
}

// 匯出函數
window.API = {
  get,
  post,
  put,
  patch,
  delete: deleteRequest,
  getToken,
  saveToken,
  removeToken,
  isAuthenticated,
  requireAuth
};

// ===== 登出功能 =====
function logout() {
    // 1. 清除瀏覽器儲存的登入資訊 (Token 和 User Data)
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    // 2. 強制跳轉回登入頁面 (index.html)
    window.location.href = 'index.html';
}
window.logout = logout;
