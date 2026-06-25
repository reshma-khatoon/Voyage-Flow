const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true },
  category: { type: String },
  rating: { type: Number, default: 0 },
  price: { type: Number },
  duration: { type: String },
  description: { type: String },
  images: [{ type: String }],
  availability: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Activity', activitySchema);
