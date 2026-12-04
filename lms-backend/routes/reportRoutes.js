const express = require('express');
const router = express.Router();
const ExcelJS = require('exceljs');
const FreightOrder = require('../models/FreightOrder');
const Inventory = require('../models/Inventory');
const DeliverySchedule = require('../models/DeliverySchedule');

function styleHeaderRow(worksheet) {
  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF2563EB' }
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
  headerRow.height = 24;
}

async function populateOrdersSheet(workbook) {
  const sheet = workbook.addWorksheet('Orders Report');
  sheet.columns = [
    { header: 'Order No', key: 'orderNo', width: 24 },
    { header: 'Customer', key: 'customer', width: 20 },
    { header: 'Destination', key: 'destination', width: 28 },
    { header: 'Status', key: 'status', width: 15 },
    { header: 'Order Date', key: 'date', width: 15 },
    { header: 'Created At', key: 'createdAt', width: 22 }
  ];
  styleHeaderRow(sheet);

  const orders = await FreightOrder.find().sort({ createdAt: -1 });
  orders.forEach(o => {
    sheet.addRow({
      orderNo: o.orderNo,
      customer: o.customer,
      destination: o.destination,
      status: o.status,
      date: o.date,
      createdAt: o.createdAt ? new Date(o.createdAt).toLocaleString() : ''
    });
  });
}

async function populateInventorySheet(workbook) {
  const sheet = workbook.addWorksheet('Inventory Report');
  sheet.columns = [
    { header: 'SKU', key: 'sku', width: 18 },
    { header: 'Product Name', key: 'productName', width: 24 },
    { header: 'Category', key: 'category', width: 16 },
    { header: 'Quantity', key: 'quantity', width: 12 },
    { header: 'Min Stock', key: 'minStock', width: 12 },
    { header: 'Unit', key: 'unit', width: 10 },
    { header: 'Location', key: 'location', width: 18 },
    { header: 'Stock Status', key: 'stockStatus', width: 15 }
  ];
  styleHeaderRow(sheet);

  const items = await Inventory.find().sort({ sku: 1 });
  items.forEach(item => {
    const isLow = item.quantity <= item.minStock;
    const row = sheet.addRow({
      sku: item.sku,
      productName: item.productName,
      category: item.category,
      quantity: item.quantity,
      minStock: item.minStock,
      unit: item.unit,
      location: item.location,
      stockStatus: isLow ? 'Low Stock' : 'Normal'
    });
    if (isLow) {
      row.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFEE2E2' }
      };
    }
  });
}

async function populateDeliverySheet(workbook) {
  const sheet = workbook.addWorksheet('Delivery Report');
  sheet.columns = [
    { header: 'Tracking No', key: 'trackingNo', width: 20 },
    { header: 'Order No', key: 'orderNo', width: 24 },
    { header: 'Buyer Name', key: 'buyerName', width: 18 },
    { header: 'Buyer Phone', key: 'buyerPhone', width: 16 },
    { header: 'Destination', key: 'address', width: 26 },
    { header: 'Delivery Method', key: 'deliveryMethod', width: 16 },
    { header: 'Scheduled Date', key: 'scheduledDate', width: 20 },
    { header: 'Driver / Vehicle', key: 'driver', width: 22 },
    { header: 'Status', key: 'status', width: 16 }
  ];
  styleHeaderRow(sheet);

  const schedules = await DeliverySchedule.find().sort({ scheduledDate: -1 });
  schedules.forEach(s => {
    sheet.addRow({
      trackingNo: s.trackingNo,
      orderNo: s.orderNo,
      buyerName: s.buyerInfo?.name || '',
      buyerPhone: s.buyerInfo?.phone || 'N/A',
      address: s.buyerInfo?.address || '',
      deliveryMethod: s.deliveryMethod,
      scheduledDate: s.scheduledDate ? new Date(s.scheduledDate).toLocaleString() : '',
      driver: `${s.driverName} (${s.vehicleNo})`,
      status: s.status
    });
  });
}

async function sendWorkbook(res, workbook, filename) {
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  await workbook.xlsx.write(res);
  res.end();
}

router.get('/summary', async (req, res) => {
  try {
    const [totalOrders, totalInventory, lowStockItems, totalSchedules, deliveredSchedules] =
      await Promise.all([
        FreightOrder.countDocuments(),
        Inventory.countDocuments(),
        Inventory.countDocuments({ $expr: { $lte: ['$quantity', '$minStock'] } }),
        DeliverySchedule.countDocuments(),
        DeliverySchedule.countDocuments({ status: 'Delivered' })
      ]);

    res.json({
      status: 'success',
      data: {
        totalOrders,
        totalInventory,
        lowStockItems,
        totalSchedules,
        deliveredSchedules
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.get('/orders/excel', async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    await populateOrdersSheet(workbook);
    const dateStr = new Date().toISOString().slice(0, 10);
    await sendWorkbook(res, workbook, `Orders_Report_${dateStr}.xlsx`);
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.get('/inventory/excel', async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    await populateInventorySheet(workbook);
    const dateStr = new Date().toISOString().slice(0, 10);
    await sendWorkbook(res, workbook, `Inventory_Report_${dateStr}.xlsx`);
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.get('/delivery/excel', async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    await populateDeliverySheet(workbook);
    const dateStr = new Date().toISOString().slice(0, 10);
    await sendWorkbook(res, workbook, `Delivery_Report_${dateStr}.xlsx`);
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.get('/all/excel', async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    await populateOrdersSheet(workbook);
    await populateInventorySheet(workbook);
    await populateDeliverySheet(workbook);
    const dateStr = new Date().toISOString().slice(0, 10);
    await sendWorkbook(res, workbook, `LMS_Full_Report_${dateStr}.xlsx`);
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

module.exports = router;