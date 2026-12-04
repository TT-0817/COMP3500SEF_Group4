const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    productName: {
      type: String,
      required: true,
      trim: true
    },
    category: {
      type: String,
      required: true,
      enum: ['Electronics', 'Clothing', 'Food', 'Furniture', 'Other']
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },
    minStock: {
      type: Number,
      required: true,
      default: 10
    },
    unit: {
      type: String,
      required: true,
      default: 'pcs'
    },
    location: {
      type: String,
      default: 'Warehouse A'
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// 自動更新 lastUpdated
inventorySchema.pre('save', function (next) {
  this.lastUpdated = new Date();
  next();
});

module.exports = mongoose.model('Inventory', inventorySchema);