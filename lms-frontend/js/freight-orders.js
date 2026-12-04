// ===== 載入訂單列表 =====
async function loadOrders() {
    const tbody = document.getElementById('orders-table-body');
    try {
        const response = await API.get('/freight-orders');
        const orders = response.data;
        
        tbody.innerHTML = '';
        orders.forEach(order => {
            const row = `
                <tr>
                    <td>${order.orderNo}</td>
                    <td>${order.customer}</td>
                    <td>${order.destination}</td>
                    <td><span class="badge badge-${order.status.replace(' ', '-').toLowerCase()}">${order.status}</span></td>
                    <td>${order.date}</td>
                    <td>
                        <!-- 注意：這裡拿掉了 onchange，並將 id 放入 data-id 中 -->
                        <select class="status-select" data-id="${order._id}">
                            <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
                            <option value="In Transit" ${order.status === 'In Transit' ? 'selected' : ''}>In Transit</option>
                            <option value="Delivered" ${order.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
                        </select>
                        <button onclick="deleteOrder('${order._id}')" class="btn-danger" style="margin-left: 5px;">刪除</button>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    } catch (error) {
        console.error('Failed to load orders:', error);
    }
}

// ===== 新增訂單 =====
document.getElementById('order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const customer = document.getElementById('order-customer').value;
    const destination = document.getElementById('order-dest').value;

    try {
        await API.post('/freight-orders', { customer, destination });
        document.getElementById('order-form').reset();
        loadOrders();
    } catch (error) {
        alert(error.message);
    }
});

// ===== 更新訂單狀態 (修正後的寫法) =====
// 使用全域的事件監聽來攔截所有狀態下拉選單的變更
document.addEventListener('change', async function(e) {
    // 檢查是否點到了 class 為 'status-select' 的元件
    if (e.target.classList.contains('status-select')) {
        const id = e.target.getAttribute('data-id'); // 取得訂單 ID
        const newStatus = e.target.value; // 取得新的狀態

        try {
            // 使用 await 確保後端成功更新後，前端才刷新
            await API.put(`/freight-orders/${id}`, { status: newStatus });
            loadOrders(); // 重新載入列表以顯示最新狀態
        } catch (error) {
            alert(error.message);
        }
    }
});

// ===== 刪除訂單 =====
async function deleteOrder(id) {
    if(!confirm('Are you sure you want to cancel this order?')) return;
    
    try {
        await API.delete(`/freight-orders/${id}`);
        loadOrders();
    } catch (error) {
        alert(error.message);
    }
}

// 頁面載入時執行
document.addEventListener('DOMContentLoaded', loadOrders);