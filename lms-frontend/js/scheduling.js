API.requireAuth();

function showScheduleMsg(text, type = 'success') {
  const el = document.getElementById('schedule-msg');
  el.textContent = text;
  el.className = `message ${type}`;
  el.style.display = 'block';
  setTimeout(() => (el.style.display = 'none'), 3500);
}

// 載入可排程的訂單到下拉選單
async function loadOrderOptions() {
  try {
    const res = await API.get('/freight-orders');
    const select = document.getElementById('sch-order');
    select.innerHTML = '<option value="">Select Freight Order</option>';
    res.data.forEach(order => {
      const opt = document.createElement('option');
      opt.value = order._id;
      opt.textContent = `${order.orderNo} - ${order.customer} (${order.destination})`;
      select.appendChild(opt);
    });
  } catch (err) {
    console.error('Failed to load orders:', err);
  }
}

// 載入所有排程
async function loadSchedules() {
  const method = document.getElementById('filter-method').value;
  const status = document.getElementById('filter-status').value;
  const params = new URLSearchParams();
  if (method) params.append('deliveryMethod', method);
  if (status) params.append('status', status);

  try {
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await API.get(`/schedules${query}`);
    const tbody = document.getElementById('schedules-tbody');
    tbody.innerHTML = '';

    if (res.data.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">No schedules found</td></tr>';
      return;
    }

    const statuses = ['Scheduled', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Delayed', 'Cancelled'];

    res.data.forEach(sch => {
      const optionsHtml = statuses
        .map(s => `<option value="${s}" ${sch.status === s ? 'selected' : ''}>${s}</option>`)
        .join('');

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${sch.trackingNo}</strong></td>
        <td>${sch.orderNo}</td>
        <td>${sch.buyerInfo?.name || ''}<br><small style="color:var(--text-secondary);">${sch.buyerInfo?.address || ''}</small></td>
        <td>${sch.deliveryMethod}</td>
        <td>${new Date(sch.scheduledDate).toLocaleString()}</td>
        <td>${sch.driverName} (${sch.vehicleNo})</td>
        <td>
          <select class="status-dropdown" data-id="${sch._id}">
            ${optionsHtml}
          </select>
        </td>
        <td>
          <a href="tracking.html?code=${sch.orderNo}" class="btn btn-primary" style="width:auto; padding:6px 10px; font-size:13px;">Track</a>
          <button onclick="deleteSchedule('${sch._id}')" class="btn btn-danger" style="padding:6px 10px; font-size:13px;">Delete</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    showScheduleMsg(err.message, 'error');
  }
}

// 自動排程按鈕
document.getElementById('auto-schedule-btn').addEventListener('click', async () => {
  try {
    const res = await API.post('/schedules/auto-schedule', {});
    showScheduleMsg(res.message, 'success');
    loadSchedules();
  } catch (err) {
    showScheduleMsg(err.message, 'error');
  }
});

// 手動建立排程
document.getElementById('schedule-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    orderId: document.getElementById('sch-order').value,
    deliveryMethod: document.getElementById('sch-method').value,
    scheduledDate: document.getElementById('sch-date').value,
    driverName: document.getElementById('sch-driver').value,
    vehicleNo: document.getElementById('sch-vehicle').value,
    buyerPhone: document.getElementById('sch-phone').value,
    buyerEmail: document.getElementById('sch-email').value,
    notes: document.getElementById('sch-notes').value
  };

  try {
    await API.post('/schedules', payload);
    document.getElementById('schedule-form').reset();
    showScheduleMsg('Schedule created successfully', 'success');
    loadSchedules();
  } catch (err) {
    showScheduleMsg(err.message, 'error');
  }
});

// 配送狀態更新（變更下拉選單即更新並寫入追蹤與通知）
document.addEventListener('change', async (e) => {
  if (e.target.classList.contains('status-dropdown')) {
    const id = e.target.getAttribute('data-id');
    const status = e.target.value;
    const location = prompt('Enter current location (optional):', 'Distribution Center') || 'Distribution Center';

    try {
      await API.patch(`/schedules/${id}/status`, {
        status,
        location,
        description: `Status updated to ${status} at ${location}`,
        notifyChannel: 'Email'
      });
      showScheduleMsg(`Status updated to ${status} & buyer notified`, 'success');
      loadSchedules();
    } catch (err) {
      showScheduleMsg(err.message, 'error');
    }
  }
});

// 刪除排程
async function deleteSchedule(id) {
  if (!confirm('Delete this delivery schedule?')) return;
  try {
    await API.delete(`/schedules/${id}`);
    showScheduleMsg('Schedule deleted', 'success');
    loadSchedules();
  } catch (err) {
    showScheduleMsg(err.message, 'error');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadOrderOptions();
  loadSchedules();
});