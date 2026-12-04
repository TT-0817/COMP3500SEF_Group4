const express = require('express');
const router = express.Router();
const DeliverySchedule = require('../models/DeliverySchedule');
const FreightOrder = require('../models/FreightOrder');

router.get('/', async (req, res) => {
  try {
    const schedules = await DeliverySchedule.find().sort({ updatedAt: -1 });
    res.json({ status: 'success', data: schedules });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.get('/:code', async (req, res) => {
  try {
    const code = req.params.code.trim();

    const schedule = await DeliverySchedule.findOne({
      $or: [
        { orderNo: { $regex: `^${code}$`, $options: 'i' } },
        { trackingNo: { $regex: `^${code}$`, $options: 'i' } }
      ]
    });

    if (schedule) {
      return res.json({ status: 'success', data: schedule });
    }

    const order = await FreightOrder.findOne({
      orderNo: { $regex: `^${code}$`, $options: 'i' }
    });

    if (!order) {
      return res.status(404).json({
        status: 'error',
        message: 'No shipment or order found with that Order / Tracking Number'
      });
    }

    res.json({
      status: 'success',
      data: {
        _id: null,
        trackingNo: 'Not Assigned Yet',
        orderNo: order.orderNo,
        status: order.status,
        deliveryMethod: 'Pending Scheduling',
        scheduledDate: null,
        driverName: 'Unassigned',
        vehicleNo: 'TBA',
        buyerInfo: {
          name: order.customer,
          phone: 'N/A',
          email: 'N/A',
          address: order.destination
        },
        trackingHistory: [
          {
            status: order.status,
            location: 'Order System',
            description: 'Order created and awaiting delivery scheduling',
            timestamp: order.createdAt
          }
        ],
        notifications: []
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

router.post('/:id/notify', async (req, res) => {
  try {
    const { message, channel } = req.body;
    const schedule = await DeliverySchedule.findById(req.params.id);

    if (!schedule) {
      return res.status(404).json({ status: 'error', message: 'Shipment not found' });
    }

    const notification = {
      message: message || `Status update: Your order ${schedule.orderNo} is currently "${schedule.status}".`,
      channel: channel || 'Email',
      recipient: schedule.buyerInfo.email !== 'N/A' ? schedule.buyerInfo.email : schedule.buyerInfo.name,
      sentAt: new Date(),
      isRead: false
    };

    schedule.notifications.push(notification);
    await schedule.save();

    res.status(201).json({
      status: 'success',
      message: `Notification sent via ${notification.channel}`,
      data: schedule.notifications
    });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

router.patch('/:id/notifications/:notifId/read', async (req, res) => {
  try {
    const schedule = await DeliverySchedule.findById(req.params.id);
    if (!schedule) {
      return res.status(404).json({ status: 'error', message: 'Shipment not found' });
    }

    const notif = schedule.notifications.id(req.params.notifId);
    if (!notif) {
      return res.status(404).json({ status: 'error', message: 'Notification not found' });
    }

    notif.isRead = true;
    await schedule.save();

    res.json({ status: 'success', message: 'Notification marked as read', data: schedule.notifications });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

module.exports = router;