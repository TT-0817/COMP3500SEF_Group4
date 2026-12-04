const express = require('express');
const router = express.Router();
const DeliverySchedule = require('../models/DeliverySchedule');
const FreightOrder = require('../models/FreightOrder');
const User = require('../models/User');

function generateTrackingNo() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `TRK-${datePart}-${rand}`;
}

function inferDeliveryMethod(destination = '') {
  const dest = destination.toLowerCase();
  if (dest.includes('air') || dest.includes('usa') || dest.includes('uk') || dest.includes('japan')) {
    return 'Air Freight';
  }
  if (dest.includes('port') || dest.includes('sea') || dest.includes('harbour')) {
    return 'Sea Freight';
  }
  if (dest.includes('urgent') || dest.includes('express')) {
    return 'Express';
  }
  return 'Standard';
}

function mapToOrderStatus(scheduleStatus) {
  if (['Picked Up', 'In Transit', 'Out for Delivery'].includes(scheduleStatus)) return 'In Transit';
  if (scheduleStatus === 'Delivered') return 'Delivered';
  if (scheduleStatus === 'Cancelled') return 'Cancelled';
  return 'Pending';
}

router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.deliveryMethod) filter.deliveryMethod = req.query.deliveryMethod;

    const schedules = await DeliverySchedule.find(filter).sort({ scheduledDate: 1 });
    res.json({ status: 'success', data: schedules });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.post('/auto-schedule', async (req, res) => {
  try {
    const pendingOrders = await FreightOrder.find({ status: 'Pending' });
    const existingSchedules = await DeliverySchedule.find({}, 'orderId');
    const scheduledIds = new Set(existingSchedules.map(s => s.orderId.toString()));

    const unscheduledOrders = pendingOrders.filter(o => !scheduledIds.has(o._id.toString()));

    if (unscheduledOrders.length === 0) {
      return res.json({
        status: 'success',
        message: 'No pending orders need auto-scheduling',
        data: []
      });
    }

    const drivers = [
      { name: 'Chan Tai Man', vehicle: 'VAN-101' },
      { name: 'Lee Siu Ming', vehicle: 'VAN-102' },
      { name: 'Wong Ka Fai', vehicle: 'TRUCK-201' }
    ];

    const createdSchedules = [];

    for (let i = 0; i < unscheduledOrders.length; i++) {
      const order = unscheduledOrders[i];
      const assigned = drivers[i % drivers.length];
      const method = inferDeliveryMethod(order.destination);

      const scheduledDate = new Date();
      scheduledDate.setDate(scheduledDate.getDate() + 1);
      scheduledDate.setHours(9 + (i % 8), 0, 0, 0);

      const matchedUser = await User.findOne({ username: order.customer });

      const schedule = await DeliverySchedule.create({
        trackingNo: generateTrackingNo(),
        orderId: order._id,
        orderNo: order.orderNo,
        buyerInfo: {
          name: order.customer,
          phone: matchedUser?.profile?.phone || 'N/A',
          email: matchedUser?.email || 'N/A',
          address: order.destination
        },
        deliveryMethod: method,
        scheduledDate,
        driverName: assigned.name,
        vehicleNo: assigned.vehicle,
        status: 'Scheduled',
        notes: 'Auto-scheduled by system',
        trackingHistory: [
          {
            status: 'Scheduled',
            location: 'Main Warehouse',
            description: `Auto-scheduled via ${method}, assigned to ${assigned.name} (${assigned.vehicle})`
          }
        ],
        notifications: [
          {
            message: `Your order ${order.orderNo} has been scheduled for delivery on ${scheduledDate.toISOString().slice(0, 10)} (${method}).`,
            channel: 'System',
            recipient: matchedUser?.email || order.customer
          }
        ]
      });

      createdSchedules.push(schedule);
    }

    res.status(201).json({
      status: 'success',
      message: `Auto-scheduled ${createdSchedules.length} order(s) successfully`,
      data: createdSchedules
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      orderId,
      deliveryMethod,
      scheduledDate,
      driverName,
      vehicleNo,
      buyerPhone,
      buyerEmail,
      notes
    } = req.body;

    const order = await FreightOrder.findById(orderId);
    if (!order) {
      return res.status(404).json({ status: 'error', message: 'Freight order not found' });
    }

    const exists = await DeliverySchedule.findOne({ orderId });
    if (exists) {
      return res.status(400).json({ status: 'error', message: 'Schedule already exists for this order' });
    }

    const newSchedule = await DeliverySchedule.create({
      trackingNo: generateTrackingNo(),
      orderId: order._id,
      orderNo: order.orderNo,
      buyerInfo: {
        name: order.customer,
        phone: buyerPhone || 'N/A',
        email: buyerEmail || 'N/A',
        address: order.destination
      },
      deliveryMethod: deliveryMethod || 'Standard',
      scheduledDate: scheduledDate ? new Date(scheduledDate) : new Date(),
      driverName: driverName || 'Unassigned',
      vehicleNo: vehicleNo || 'TBA',
      status: 'Scheduled',
      notes: notes || '',
      trackingHistory: [
        {
          status: 'Scheduled',
          location: 'Main Warehouse',
          description: `Scheduled via ${deliveryMethod || 'Standard'}`
        }
      ],
      notifications: [
        {
          message: `Order ${order.orderNo} has been scheduled for ${deliveryMethod || 'Standard'} delivery.`,
          channel: 'System',
          recipient: buyerEmail || order.customer
        }
      ]
    });

    res.status(201).json({ status: 'success', message: 'Schedule created', data: newSchedule });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { deliveryMethod, scheduledDate, driverName, vehicleNo, notes } = req.body;
    const updateData = {};
    if (deliveryMethod) updateData.deliveryMethod = deliveryMethod;
    if (scheduledDate) updateData.scheduledDate = new Date(scheduledDate);
    if (driverName !== undefined) updateData.driverName = driverName;
    if (vehicleNo !== undefined) updateData.vehicleNo = vehicleNo;
    if (notes !== undefined) updateData.notes = notes;

    const schedule = await DeliverySchedule.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!schedule) {
      return res.status(404).json({ status: 'error', message: 'Schedule not found' });
    }

    res.json({ status: 'success', message: 'Schedule updated', data: schedule });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

router.patch('/:id/status', async (req, res) => {
  try {
    const { status, location, description, notifyChannel } = req.body;
    const schedule = await DeliverySchedule.findById(req.params.id);

    if (!schedule) {
      return res.status(404).json({ status: 'error', message: 'Schedule not found' });
    }

    schedule.status = status;

    schedule.trackingHistory.push({
      status,
      location: location || 'In Transit Hub',
      description: description || `Delivery status updated to ${status}`,
      timestamp: new Date()
    });

    schedule.notifications.push({
      message: `Order ${schedule.orderNo} (${schedule.trackingNo}) status updated to "${status}" at ${location || 'Logistics Hub'}.`,
      channel: notifyChannel || 'System',
      recipient: schedule.buyerInfo.email !== 'N/A' ? schedule.buyerInfo.email : schedule.buyerInfo.name,
      sentAt: new Date(),
      isRead: false
    });

    await schedule.save();

    await FreightOrder.findByIdAndUpdate(schedule.orderId, {
      status: mapToOrderStatus(status)
    });

    res.json({ status: 'success', message: 'Delivery status updated & notification logged', data: schedule });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const schedule = await DeliverySchedule.findByIdAndDelete(req.params.id);
    if (!schedule) {
      return res.status(404).json({ status: 'error', message: 'Schedule not found' });
    }
    res.json({ status: 'success', message: 'Schedule deleted' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

module.exports = router;