const mongoose = require('mongoose');

const hotelSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true },
  address: { type: String },
  images: [{ type: String }],
  rating: { type: Number, default: 0 },
  pricePerNight: { type: Number, required: true },
  amenities: [{ type: String }],
  reviews: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Review' }],
  availability: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Hotel', hotelSchema);
