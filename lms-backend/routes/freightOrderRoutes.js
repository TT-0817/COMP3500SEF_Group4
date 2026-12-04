const express = require('express');
const router = express.Router();
const FreightOrder = require('../models/FreightOrder');

// ===== 1. 取得所有訂單 =====
router.get('/', async (req, res) => {
  try {
    const orders = await FreightOrder.find().sort({ createdAt: -1 });
    res.json({ status: 'success', data: orders });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// ===== 2. 新增訂單 =====
router.post('/', async (req, res) => {
  try {
    const { customer, destination } = req.body;

        // 自動生成訂單編號 (日期+時間+隨機數，確保唯一)
    const timestamp = new Date().toISOString().replace(/[-T:]/g, '').slice(0, 14); // 例如：20261029143025
    const randomNum = Math.floor(Math.random() * 1000).toString().padStart(3, '0'); // 例如：581
    const orderNo = `FO-${timestamp}-${randomNum}`;
    
    const newOrder = await FreightOrder.create({
      orderNo,
      customer,
      destination,
      date: new Date().toISOString().slice(0, 10)
    });

    res.status(201).json({ status: 'success', message: 'Order created', data: newOrder });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// ===== 3. 更新訂單狀態 =====
router.put('/:id', async (req, res) => {
  try {
    const { status } = req.body;

    const order = await FreightOrder.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    res.json({ status: 'success', message: 'Order updated', data: order });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// ===== 4. 刪除訂單 =====
router.delete('/:id', async (req, res) => {
  try {
    const order = await FreightOrder.findByIdAndDelete(req.params.id);

    if (!order) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    res.json({ status: 'success', message: 'Order deleted' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});
// ===== 5. Dashboard 統計 =====
router.get('/stats', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      todayOrders,
      pendingShipments,
      inTransit,
      inventoryAlerts
    ] = await Promise.all([
      // Today's Orders
      FreightOrder.countDocuments({
        createdAt: { $gte: today }
      }),
      // Pending Shipments
      FreightOrder.countDocuments({ status: 'Pending' }),
      // In Transit
      FreightOrder.countDocuments({ status: 'In Transit' }),
      // Inventory Alerts（目前沒有庫存表，先預設 0）
      0
    ]);

    res.json({
      status: 'success',
      data: {
        todayOrders,
        pendingShipments,
        inventoryAlerts,
        inTransit
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

module.exports = router;