const express = require('express');
const router = express.Router();
const Inventory = require('../models/Inventory');

// ===== 1. 取得所有庫存 =====
router.get('/', async (req, res) => {
  try {
    const items = await Inventory.find().sort({ createdAt: -1 });
    res.json({ status: 'success', data: items });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// ===== 2. 新增庫存項目 =====
router.post('/', async (req, res) => {
  try {
    const { sku, productName, category, quantity, minStock, unit, location } = req.body;

    const newItem = await Inventory.create({
      sku: sku?.toUpperCase() || 'SKU-' + Date.now(),
      productName,
      category,
      quantity: quantity || 0,
      minStock: minStock || 10,
      unit: unit || 'pcs',
      location: location || 'Warehouse A'
    });

    res.status(201).json({ status: 'success', message: 'Item added', data: newItem });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// ===== 3. 更新庫存 =====
router.put('/:id', async (req, res) => {
  try {
    const { quantity, minStock, location } = req.body;

    const updateData = {};
    if (quantity !== undefined) updateData.quantity = quantity;
    if (minStock !== undefined) updateData.minStock = minStock;
    if (location !== undefined) updateData.location = location;

    const item = await Inventory.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({ status: 'error', message: 'Item not found' });
    }

    res.json({ status: 'success', message: 'Item updated', data: item });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// ===== 4. 調整庫存數量（+/-）=====
router.patch('/:id/adjust', async (req, res) => {
  try {
    const { amount } = req.body; // 正數=入庫，負數=出庫

    if (typeof amount !== 'number') {
      return res.status(400).json({ status: 'error', message: 'Amount must be a number' });
    }

    const item = await Inventory.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ status: 'error', message: 'Item not found' });
    }

    const newQuantity = item.quantity + amount;
    if (newQuantity < 0) {
      return res.status(400).json({ status: 'error', message: 'Insufficient stock' });
    }

    item.quantity = newQuantity;
    await item.save();

    res.json({ status: 'success', message: 'Stock adjusted', data: item });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// ===== 5. 刪除庫存項目 =====
router.delete('/:id', async (req, res) => {
  try {
    const item = await Inventory.findByIdAndDelete(req.params.id);

    if (!item) {
      return res.status(404).json({ status: 'error', message: 'Item not found' });
    }

    res.json({ status: 'success', message: 'Item deleted' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// ===== 6. 取得低庫存警告 =====
router.get('/alerts/low-stock', async (req, res) => {
  try {
    const lowStockItems = await Inventory.find({
      $expr: { $lte: ['$quantity', '$minStock'] }
    }).sort({ quantity: 1 });

    res.json({ status: 'success', data: lowStockItems });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

module.exports = router;