API.requireAuth();

let currentScheduleId = null;

async function searchTracking(code) {
  const errDiv = document.getElementById('tracking-error');
  const resultDiv = document.getElementById('tracking-result');
  errDiv.style.display = 'none';

  try {
    const res = await API.get(`/tracking/${encodeURIComponent(code)}`);
    const data = res.data;
    currentScheduleId = data._id;

    // 基本與物流資料
    document.getElementById('res-orderNo').textContent = data.orderNo;
    document.getElementById('res-trackingNo').textContent = data.trackingNo;
    document.getElementById('res-status').textContent = data.status;
    document.getElementById('res-method').textContent = data.deliveryMethod;
    document.getElementById('res-date').textContent = data.scheduledDate
      ? new Date(data.scheduledDate).toLocaleString()
      : 'Not Scheduled';

    // 買家資料
    document.getElementById('res-buyer-name').textContent = data.buyerInfo?.name || 'N/A';
    document.getElementById('res-buyer-phone').textContent = data.buyerInfo?.phone || 'N/A';
    document.getElementById('res-buyer-email').textContent = data.buyerInfo?.email || 'N/A';
    document.getElementById('res-buyer-address').textContent = data.buyerInfo?.address || 'N/A';

    // 物流時間軸（最新在最上面）
    const timelineBody = document.getElementById('res-timeline');
    timelineBody.innerHTML = [...(data.trackingHistory || [])]
      .reverse()
      .map(item => `
        <tr>
          <td>${new Date(item.timestamp).toLocaleString()}</td>
          <td><strong>${item.status}</strong></td>
          <td>${item.location}</td>
          <td>${item.description}</td>
        </tr>
      `).join('');

    // 狀態通知紀錄
    renderNotifications(data.notifications || []);

    // 若尚未建立排程，隱藏手動通知按鈕
    document.getElementById('send-notify-btn').style.display = currentScheduleId ? 'inline-block' : 'none';
    resultDiv.classList.remove('hidden');
  } catch (err) {
    resultDiv.classList.add('hidden');
    errDiv.textContent = err.message;
    errDiv.style.display = 'block';
  }
}

function renderNotifications(notifications) {
  const tbody = document.getElementById('res-notifications');
  if (notifications.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No notifications sent yet</td></tr>';
    return;
  }

  tbody.innerHTML = [...notifications]
    .reverse()
    .map(n => `
      <tr>
        <td>${new Date(n.sentAt).toLocaleString()}</td>
        <td>${n.channel}</td>
        <td>${n.recipient}</td>
        <td>${n.message}</td>
        <td>
          ${n.isRead
            ? 'Read'
            : `<button onclick="markAsRead('${n._id}')" class="btn btn-primary" style="width:auto; padding:4px 10px; font-size:12px;">Mark Read</button>`
          }
        </td>
      </tr>
    `).join('');
}

// 搜尋表單提交
document.getElementById('tracking-search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = document.getElementById('tracking-input').value.trim();
  if (code) searchTracking(code);
});

// 手動發送通知
document.getElementById('send-notify-btn').addEventListener('click', async () => {
  if (!currentScheduleId) return;
  const channel = prompt('Notification channel (Email / SMS / System):', 'Email') || 'Email';
  const customMsg = prompt('Custom message (leave blank for default status update):', '');

  try {
    const res = await API.post(`/tracking/${currentScheduleId}/notify`, {
      channel,
      message: customMsg || undefined
    });
    renderNotifications(res.data);
    alert(`Notification sent via ${channel}`);
  } catch (err) {
    alert(err.message);
  }
});

// 標記已讀
async function markAsRead(notifId) {
  if (!currentScheduleId) return;
  try {
    const res = await API.patch(`/tracking/${currentScheduleId}/notifications/${notifId}/read`, {});
    renderNotifications(res.data);
  } catch (err) {
    alert(err.message);
  }
}

// 支援從排程頁帶 ?code=FO-... 直接查詢
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code');
  if (code) {
    document.getElementById('tracking-input').value = code;
    searchTracking(code);
  }
});