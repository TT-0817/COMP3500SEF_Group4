// ===== 載入庫存列表 =====
async function loadInventory() {
  const tbody = document.getElementById('inventory-table-body');
  try {
    const response = await API.get('/inventory');
    const items = response.data;

    tbody.innerHTML = '';
    items.forEach(item => {
      const isLow = item.quantity <= item.minStock;
      const statusBadge = isLow
        ? '<span class="badge badge-danger">Low Stock</span>'
        : '<span class="badge badge-success">Normal</span>';

      const row = `
        <tr style="${isLow ? 'background: #fff5f5;' : ''}">
          <td>${item.sku}</td>
          <td>${item.productName}</td>
          <td>${item.category}</td>
          <td><strong>${item.quantity}</strong> ${item.unit}</td>
          <td>${item.minStock} ${item.unit}</td>
          <td>${statusBadge}</td>
          <td>${item.location}</td>
          <td>
            <button onclick="adjustStock('${item._id}', 1)" class="btn-sm">+1</button>
            <button onclick="adjustStock('${item._id}', -1)" class="btn-sm">-1</button>
            <button onclick="deleteItem('${item._id}')" class="btn-danger btn-sm" style="margin-left:5px;">刪除</button>
          </td>
        </tr>
      `;
      tbody.innerHTML += row;
    });
  } catch (error) {
    console.error('Failed to load inventory:', error);
  }
}

// ===== 載入低庫存警告 =====
async function loadAlerts() {
  try {
    const response = await API.get('/inventory/alerts/low-stock');
    const alerts = response.data;
    const card = document.getElementById('alert-card');
    const list = document.getElementById('alert-list');

    if (alerts.length > 0) {
      card.style.display = 'block';
      list.innerHTML = alerts.map(a =>
        `<li>${a.productName} (${a.sku}) — 剩餘: ${a.quantity} ${a.unit} / 最低: ${a.minStock} ${a.unit}</li>`
      ).join('');
    } else {
      card.style.display = 'none';
    }
  } catch (error) {
    console.error('Failed to load alerts:', error);
  }
}

// ===== 新增庫存項目 =====
document.getElementById('inventory-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const data = {
    sku: document.getElementById('inv-sku').value,
    productName: document.getElementById('inv-name').value,
    category: document.getElementById('inv-category').value,
    quantity: parseInt(document.getElementById('inv-qty').value) || 0,
    minStock: parseInt(document.getElementById('inv-min').value) || 10,
    unit: document.getElementById('inv-unit').value || 'pcs',
    location: document.getElementById('inv-location').value || 'Warehouse A'
  };

  try {
    await API.post('/inventory', data);
    document.getElementById('inventory-form').reset();
    loadInventory();
    loadAlerts();
  } catch (error) {
    alert(error.message);
  }
});

// ===== 調整庫存 =====
async function adjustStock(id, amount) {
  try {
    await API.patch(`/inventory/${id}/adjust`, { amount });
    loadInventory();
    loadAlerts();
  } catch (error) {
    alert(error.message);
  }
}

// ===== 刪除項目 =====
async function deleteItem(id) {
  if (!confirm('Are you sure you want to delete this inventory item?')) return;
  try {
    await API.delete(`/inventory/${id}`);
    loadInventory();
    loadAlerts();
  } catch (error) {
    alert(error.message);
  }
}

// 頁面載入時執行
document.addEventListener('DOMContentLoaded', () => {
  loadInventory();
  loadAlerts();
});