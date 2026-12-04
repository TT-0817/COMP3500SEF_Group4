const mongoose = require('mongoose');

const freightOrderSchema = new mongoose.Schema(
  {
    orderNo: {
      type: String,
      required: true,
      unique: true
    },
    customer: {
      type: String,
      required: true
    },
    destination: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['Pending', 'In Transit', 'Delivered', 'Cancelled'],
      default: 'Pending'
    },
    date: {
      type: String,
      required: true
    }
  },
  {
    timestamps: true // 自動加入 createdAt 和 updatedAt
  }
);

module.exports = mongoose.model('FreightOrder', freightOrderSchema);