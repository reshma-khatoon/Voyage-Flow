const mongoose = require('mongoose');

const destinationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  bestTimeToVisit: { type: String },
  highlights: [{ type: String }],
  foodPlaces: [{ type: String }],
  hotels: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Hotel' }],
  activities: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Activity' }],
  transportDetails: { type: String },
  budgetEstimate: { type: String },
  gallery: [{ type: String }],
  travelTips: [{ type: String }],
  weather: { type: String },
  rating: { type: Number, default: 0 },
  location: { type: String },
  images: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Destination', destinationSchema);
