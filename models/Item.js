const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  image: {
    type: String,
    required: true,
    trim: true
  },
  imageName: {
    type: String,
    trim: true
  },
  imageLabels: [{
    type: String,
    trim: true
  }],
  category: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  inStock: {
    type: Boolean,
    default: true
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0
  },
  reviews: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for search functionality
itemSchema.index({ 
  name: 'text', 
  description: 'text', 
  category: 'text',
  imageName: 'text',
  imageLabels: 'text'
});

module.exports = mongoose.model('Item', itemSchema);
