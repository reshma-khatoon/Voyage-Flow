const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const userSchema = new mongoose.Schema({
  name: { type: String, trim: true, required: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    validate: [validator.isEmail, 'Please provide a valid email address']
  },
  phone: { type: String, trim: true },
  password: { type: String, select: false },
  profileImage: { type: String, default: '' },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  isVerified: { type: Boolean, default: false },
  socialProvider: { type: String, enum: ['google', 'facebook', 'apple', 'local'], default: 'local' },
  googleId: { type: String, select: false },
  emailVerificationToken: { type: String, select: false },
  emailVerificationExpires: Date,
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpires: Date,
  otpCode: { type: String, select: false },
  otpExpires: Date,
  refreshToken: { type: String, select: false },
  refreshTokenExpires: Date,
  savedTrips: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Destination' }],
  bookingHistory: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Booking' }],
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Destination' }],
  recentSearches: [
    {
      term: String,
      createdAt: { type: Date, default: Date.now }
    }
  ],
  preferences: {
    language: { type: String, default: 'en' },
    timezone: { type: String, default: 'UTC' },
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
      push: { type: Boolean, default: false }
    }
  },
  lastLoginAt: Date,
  createdAt: { type: Date, default: Date.now }
});

userSchema.index({ email: 1 });
userSchema.index({ googleId: 1 });
userSchema.index({ 'recentSearches.term': 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) {
    return false;
  }
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
