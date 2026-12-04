const mongoose = require('mongoose');

const trackingEventSchema = new mongoose.Schema({
  status: {
    type: String,
    required: true
  },
  location: {
    type: String,
    default: 'Distribution Center'
  },
  description: {
    type: String,
    default: ''
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const notificationSchema = new mongoose.Schema({
  message: {
    type: String,
    required: true
  },
  channel: {
    type: String,
    enum: ['System', 'Email', 'SMS'],
    default: 'System'
  },
  recipient: {
    type: String,
    default: ''
  },
  sentAt: {
    type: Date,
    default: Date.now
  },
  isRead: {
    type: Boolean,
    default: false
  }
});

const deliveryScheduleSchema = new mongoose.Schema(
  {
    trackingNo: {
      type: String,
      required: true,
      unique: true
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FreightOrder',
      required: true
    },
    orderNo: {
      type: String,
      required: true
    },
    buyerInfo: {
      name: { type: String, required: true },
      phone: { type: String, default: 'N/A' },
      email: { type: String, default: 'N/A' },
      address: { type: String, required: true }
    },
    deliveryMethod: {
      type: String,
      enum: ['Standard', 'Express', 'Air Freight', 'Sea Freight', 'Self-Pickup'],
      default: 'Standard'
    },
    scheduledDate: {
      type: Date,
      required: true
    },
    driverName: {
      type: String,
      default: 'Unassigned'
    },
    vehicleNo: {
      type: String,
      default: 'TBA'
    },
    status: {
      type: String,
      enum: [
        'Scheduled',
        'Picked Up',
        'In Transit',
        'Out for Delivery',
        'Delivered',
        'Delayed',
        'Cancelled'
      ],
      default: 'Scheduled'
    },
    notes: {
      type: String,
      default: ''
    },
    trackingHistory: [trackingEventSchema],
    notifications: [notificationSchema]
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('DeliverySchedule', deliveryScheduleSchema);