API.requireAuth();

// 載入報表摘要數據
async function loadReportSummary() {
  try {
    const res = await API.get('/reports/summary');
    const d = res.data;
    document.getElementById('rep-orders').textContent = d.totalOrders;
    document.getElementById('rep-inventory').textContent = `${d.totalInventory} (${d.lowStockItems} Low)`;
    document.getElementById('rep-deliveries').textContent = `${d.totalSchedules} (${d.deliveredSchedules} Done)`;
  } catch (err) {
    console.error('Failed to load report summary:', err);
  }
}

// 下載 Excel 檔案 (自動附帶 JWT Token)
async function downloadExcel(endpoint, fallbackFilename) {
  try {
    const token = API.getToken();
    const response = await fetch(`http://localhost:3000/api${endpoint}`, {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });

    if (!response.ok) {
      throw new Error('Failed to generate Excel report');
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fallbackFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    alert(err.message);
  }
}

document.addEventListener('DOMContentLoaded', loadReportSummary);