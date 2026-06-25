const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination' },
  hotel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hotel' },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' },
  activity: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity' },
  bookingType: { type: String, enum: ['hotel', 'flight', 'transport', 'package'], required: true },
  bookingDate: { type: Date, default: Date.now },
  travelDate: { type: Date },
  status: { type: String, enum: ['confirmed', 'pending', 'cancelled'], default: 'pending' },
  price: { type: Number, required: true },
  paymentStatus: { type: String, enum: ['paid', 'unpaid', 'refunded'], default: 'unpaid' },
  paymentDetails: { type: mongoose.Schema.Types.Mixed },
  ticketUrl: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Booking', bookingSchema);
