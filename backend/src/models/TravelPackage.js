const mongoose = require('mongoose');

const travelPackageSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, index: true },
  slug: { type: String, trim: true, unique: true, index: true },
  destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true },
  description: { type: String, required: true },
  highlights: [{ type: String }],
  itinerary: [{ day: Number, title: String, details: String }],
  price: { type: Number, required: true },
  duration: { type: String },
  travelStyle: { type: String },
  transportOptions: [{ type: String }],
  availability: { type: Boolean, default: true },
  rating: { type: Number, default: 0 },
  images: [{ type: String }],
  included: [{ type: String }],
  excluded: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
});

travelPackageSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('TravelPackage', travelPackageSchema);
