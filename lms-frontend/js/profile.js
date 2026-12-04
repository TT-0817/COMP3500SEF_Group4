/**
 * 個人資料管理模組
 * 處理個人資料查看、更新、密碼修改等功能
 */

// ===== 載入個人資料 =====
async function loadProfile(userId) {
  const profileDiv = document.getElementById('profile-content');
  const loadingDiv = document.getElementById('profile-loading');
  
  try {
    loadingDiv.classList.remove('hidden');
    profileDiv.classList.add('hidden');
    
    // 取得目前登入的使用者 ID
    const currentUserId = userId || JSON.parse(localStorage.getItem('user')).id;
    
    // 發送請求取得個人資料
    const response = await API.get(`/profile/${currentUserId}`);
    const user = response.data;
    
    // 渲染個人資料
    renderProfile(user);
  } catch (error) {
    console.error('Failed to load profile:', error);
    alert('Failed to load profile: ' + error.message);
  } finally {
    loadingDiv.classList.add('hidden');
    profileDiv.classList.remove('hidden');
  }
}

// ===== 渲染個人資料 =====
function renderProfile(user) {
  const profileContent = document.getElementById('profile-content');
  
  profileContent.innerHTML = `
    <div class="profile-header">
      <h2>Personal information</h2>
      <div class="profile-info">
        <div>
          <label>Username</label>
          <span>${user.username}</span>
        </div>
        <div>
          <label>Email</label>
          <span>${user.email}</span>
        </div>
        <div>
          <label>Role</label>
          <span>${getRoleLabel(user.role)}</span>
        </div>
        <div>
          <label>Account Status</label>
          <span>${user.isActive ? 'Active' : 'Inactive'}</span>
        </div>
        <div>
          <label>First Name</label>
          <span>${user.profile?.firstName || ''} ${user.profile?.lastName || ''}</span>
        </div>
        <div>
          <label>Phone</label>
          <span>${user.profile?.phone || 'Not Set'}</span>
        </div>
        <div>
          <label>Address</label>
          <span>${user.profile?.address || 'Not Set'}</span>
        </div>
        <div>
          <label>Registration Date</label>
          <span>${new Date(user.createdAt).toLocaleDateString('zh-TW')}</span>
        </div>
      </div>
    </div>
  `;
}

// ===== 更新個人資料 =====
async function updateProfile(event) {
  event.preventDefault();
  
  const userId = JSON.parse(localStorage.getItem('user')).id;
  const messageDiv = document.getElementById('profile-message');
  
  const updateData = {
    profile: {
      firstName: document.getElementById('profile-firstName').value,
      lastName: document.getElementById('profile-lastName').value,
      phone: document.getElementById('profile-phone').value,
      address: document.getElementById('profile-address').value
    },
    email: document.getElementById('profile-email').value,
    username: document.getElementById('profile-username').value
  };

  try {
    const response = await API.put(`/profile/${userId}`, updateData);
    showMessage(messageDiv, response.message || 'Profile updated successfully', 'success');
    
    // 更新 localStorage 中的使用者資訊
    const updatedUser = { ...JSON.parse(localStorage.getItem('user')), ...response.data };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    
    // 重新載入個人資料
    loadProfile(userId);
  } catch (error) {
    showMessage(messageDiv, error.message || 'Failed to update profile, please try again later', 'error');
  }
}

// ===== 修改密碼 =====
async function changePassword(event) {
  event.preventDefault();
  
  const userId = JSON.parse(localStorage.getItem('user')).id;
  const messageDiv = document.getElementById('password-message');
  
  const currentPassword = document.getElementById('current-password').value;
  const newPassword = document.getElementById('new-password').value;
  const confirmNewPassword = document.getElementById('confirm-new-password').value;

  // 驗證新密碼
  if (newPassword !== confirmNewPassword) {
    showMessage(messageDiv, 'The two passwords did not match.', 'error');
    return;
  }

  if (newPassword.length < 6) {
    showMessage(messageDiv, 'New password must be at least 6 characters long.', 'error');
    return;
  }

  try {
    await API.put(`/profile/${userId}/password`, {
      currentPassword,
      newPassword
    });
    showMessage(messageDiv, 'Password updated successfully', 'success');
    
    // 清空表單
    document.getElementById('change-password-form').reset();
  } catch (error) {
    showMessage(messageDiv, error.message || 'Failed to update password', 'error');
  }
}

// ===== 取得角色顯示文字 =====
function getRoleLabel(role) {
  const roleMap = {
    'admin': 'Admin',
    'manager': 'Manager',
    'staff': 'Staff',
    'customer': 'Customer'
  };
  return roleMap[role] || role;
}

// 匯出函數
window.Profile = {
  loadProfile,
  updateProfile,
  changePassword,
  renderProfile,
  getRoleLabel
};

