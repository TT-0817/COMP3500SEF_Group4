/**
 * 認證邏輯模組
 * 處理註冊、登入、登出等使用者認證操作
 */

// ===== 註冊功能 =====
async function register(event) {
  event.preventDefault();
  
  // 取得表單資料
  const username = document.getElementById('register-username').value;
  const email = document.getElementById('register-email').value;
  const password = document.getElementById('register-password').value;
  const confirmPassword = document.getElementById('register-confirm-password').value;
  const role = document.getElementById('register-role').value;
  const messageDiv = document.getElementById('register-message');

  // 前端驗證
  if (password !== confirmPassword) {
    showMessage(messageDiv, 'The two passwords did not match.', 'error');
    return;
  }

  if (password.length < 6) {
    showMessage(messageDiv, 'Password must be at least 6 characters long.', 'error');
    return;
  }

  try {
    // 發送註冊請求
    const response = await API.post('/auth/register', { username, email, password, role });
    
    // 儲存 Token
    API.saveToken(response.data.token);
    
    showMessage(messageDiv, 'Registration successful! Redirecting...', 'success');
    
    // 跳轉到儀表板
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 1000);
  } catch (error) {
    showMessage(messageDiv, error.message || 'Registration failed, please try again later', 'error');
  }
}

// ===== 登入功能 =====
async function login(event) {
  event.preventDefault();
  
  // 取得表單資料
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const messageDiv = document.getElementById('login-message');

  try {
    // 發送登入請求
    const response = await API.post('/auth/login', { email, password });
    
    // 儲存 Token 和使用者資訊
    API.saveToken(response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
    
    showMessage(messageDiv, 'Login successful! Redirecting...', 'success');
    
    // 跳轉到儀表板
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 1000);
  } catch (error) {
    showMessage(messageDiv, error.message || 'Login failed, please check your email and password', 'error');
  }
}

// ===== 登出功能 =====
function logout() {
    // 1. 清除瀏覽器儲存的登入資訊
    localStorage.removeItem('user');
    localStorage.removeItem('token'); // 如果你有存 token 的話也一併清除

    // 2. 強制跳轉回登入頁面
    window.location.href = 'index.html'; 
}

// 將函數綁定到全域 Auth 物件
window.Auth = {
    logout
};

// ===== 顯示訊息 =====
function showMessage(element, message, type) {
  element.textContent = message;
  element.className = `message ${type}`;
  element.style.display = 'block';
  
  // 3 秒後自動隱藏成功訊息
  if (type === 'success') {
    setTimeout(() => {
      element.style.display = 'none';
    }, 3000);
  }
}

// ===== 頁面載入時檢查登入狀態 =====
document.addEventListener('DOMContentLoaded', () => {
  // 如果當前頁面是登入或註冊頁，且已登入，則跳轉到儀表板
  const currentPath = window.location.pathname;
  if (currentPath.endsWith('index.html') || currentPath.endsWith('/')) {
    // 登入頁 - 不做處理
  } else if (API.isAuthenticated()) {
    // 其他頁面需要登入才能存取
    // 這部分由各個頁面的 JavaScript 單獨處理
  }
});

// 匯出函數到全域
window.Auth = {
  register,
  login,
  logout,
  showMessage
};
