const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const axios = require('axios');
const User = require('../models/User');
const sendEmail = require('../utils/email');
const ErrorResponse = require('../utils/errorResponse');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (userId) => jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });
const generateRefreshToken = (userId) => jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: `${process.env.REFRESH_TOKEN_EXPIRES_DAYS || 30}d` });

const createCookies = (res, accessToken, refreshToken, rememberMe) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const accessOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 60 * 60 * 1000
  };
  const refreshOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000
  };
  res.cookie('token', accessToken, accessOptions);
  res.cookie('refreshToken', refreshToken, refreshOptions);
};

const sendTokenResponse = async (user, statusCode, res, rememberMe = false) => {
  const accessToken = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  user.refreshTokenExpires = Date.now() + (rememberMe ? 30 : 7) * 24 * 60 * 60 * 1000;
  await user.save({ validateBeforeSave: false });

  const userData = user.toObject ? user.toObject() : { ...user };
  delete userData.password;
  delete userData.refreshToken;
  delete userData.otpCode;

  createCookies(res, accessToken, refreshToken, rememberMe);
  res.status(statusCode).json({ success: true, token: accessToken, user: userData, expiresIn: process.env.JWT_EXPIRES_IN });
};

exports.registerUser = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return next(new ErrorResponse('Name, email and password are required', 400));
    }
    const userExists = await User.findOne({ email });
    if (userExists) {
      return next(new ErrorResponse('User already exists', 400));
    }
    const user = await User.create({ name, email, password, phone });
    const verificationToken = crypto.randomBytes(20).toString('hex');
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = Date.now() + 3600000;
    await user.save({ validateBeforeSave: false });
    const verificationUrl = `${req.protocol}://${req.get('host')}/api/auth/verify-email?token=${verificationToken}`;
    await sendEmail({
      to: user.email,
      subject: 'Verify your VoyageFlow account',
      text: `Verify your account by visiting: ${verificationUrl}`
    });
    await sendTokenResponse(user, 201, res);
  } catch (error) {
    next(error);
  }
};

exports.loginUser = async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;
    if (!email || !password) {
      return next(new ErrorResponse('Email and password are required', 400));
    }
    const user = await User.findOne({ email }).select('+password +refreshToken');
    if (!user || !(await user.matchPassword(password))) {
      return next(new ErrorResponse('Invalid credentials', 401));
    }
    if (!user.isVerified) {
      return next(new ErrorResponse('Please verify your email before logging in', 401));
    }
    user.lastLoginAt = Date.now();
    await user.save({ validateBeforeSave: false });
    await sendTokenResponse(user, 200, res, rememberMe);
  } catch (error) {
    next(error);
  }
};

exports.googleSignIn = async (req, res, next) => {
  try {
    const { idToken, rememberMe } = req.body;
    if (!idToken) {
      return next(new ErrorResponse('Google ID token is required', 400));
    }
    const ticket = await googleClient.verifyIdToken({ idToken, audience: process.env.GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    const { email, name, picture, sub } = payload;
    if (!email) {
      return next(new ErrorResponse('Unable to verify Google account', 400));
    }
    let user = await User.findOne({ email }).select('+refreshToken');
    if (!user) {
      user = await User.create({
        name,
        email,
        profileImage: picture,
        socialProvider: 'google',
        googleId: sub,
        isVerified: true
      });
    } else {
      user.socialProvider = 'google';
      user.googleId = sub;
      user.profileImage = user.profileImage || picture;
      user.isVerified = true;
      user.lastLoginAt = Date.now();
      await user.save({ validateBeforeSave: false });
    }
    await sendTokenResponse(user, 200, res, rememberMe);
  } catch (error) {
    next(error);
  }
};

exports.refreshToken = async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (!refreshToken) {
      return next(new ErrorResponse('Refresh token missing', 401));
    }
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== refreshToken || user.refreshTokenExpires < Date.now()) {
      return next(new ErrorResponse('Invalid refresh token', 401));
    }
    await sendTokenResponse(user, 200, res, true);
  } catch (error) {
    next(error);
  }
};

exports.logoutUser = async (req, res, next) => {
  if (req.user) {
    req.user.refreshToken = undefined;
    req.user.refreshTokenExpires = undefined;
    await req.user.save({ validateBeforeSave: false });
  }
  res.cookie('token', 'none', { expires: new Date(Date.now() + 10 * 1000), httpOnly: true, sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', secure: process.env.NODE_ENV === 'production' });
  res.cookie('refreshToken', 'none', { expires: new Date(Date.now() + 10 * 1000), httpOnly: true, sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', secure: process.env.NODE_ENV === 'production' });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const token = req.query.token || req.body.token;
    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: Date.now() }
    });
    if (!user) {
      return next(new ErrorResponse('Invalid or expired token', 400));
    }
    user.isVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();
    res.status(200).json({ success: true, message: 'Email verified successfully' });
  } catch (error) {
    next(error);
  }
};

exports.resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return next(new ErrorResponse('No user with that email', 404));
    }
    if (user.isVerified) {
      return next(new ErrorResponse('Email already verified', 400));
    }
    const verificationToken = crypto.randomBytes(20).toString('hex');
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = Date.now() + 3600000;
    await user.save({ validateBeforeSave: false });
    const verificationUrl = `${req.protocol}://${req.get('host')}/api/auth/verify-email?token=${verificationToken}`;
    await sendEmail({
      to: user.email,
      subject: 'Verify your VoyageFlow account',
      text: `Verify your account by visiting: ${verificationUrl}`
    });
    res.status(200).json({ success: true, message: 'Verification email resent' });
  } catch (error) {
    next(error);
  }
};

exports.sendOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return next(new ErrorResponse('No user with that email', 404));
    }
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.otpCode = otpCode;
    user.otpExpires = Date.now() + 10 * 60 * 1000;
    await user.save({ validateBeforeSave: false });
    await sendEmail({
      to: user.email,
      subject: 'Your VoyageFlow OTP Code',
      text: `Your OTP code is ${otpCode}. It expires in 10 minutes.`
    });
    res.status(200).json({ success: true, message: 'OTP sent to your email' });
  } catch (error) {
    next(error);
  }
};

exports.verifyOtp = async (req, res, next) => {
  try {
    const { email, otpCode, rememberMe } = req.body;
    const user = await User.findOne({ email }).select('+refreshToken');
    if (!user || user.otpCode !== otpCode || user.otpExpires < Date.now()) {
      return next(new ErrorResponse('Invalid or expired OTP code', 400));
    }
    user.otpCode = undefined;
    user.otpExpires = undefined;
    user.isVerified = true;
    user.lastLoginAt = Date.now();
    await user.save({ validateBeforeSave: false });
    await sendTokenResponse(user, 200, res, rememberMe);
  } catch (error) {
    next(error);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return next(new ErrorResponse('No user with that email', 404));
    }
    const resetToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000;
    await user.save({ validateBeforeSave: false });
    const resetUrl = `${req.protocol}://${req.get('host')}/reset-password?token=${resetToken}`;
    await sendEmail({
      to: user.email,
      subject: 'VoyageFlow password reset',
      text: `Reset your password by visiting: ${resetUrl}`
    });
    res.status(200).json({ success: true, message: 'Password reset email sent' });
  } catch (error) {
    next(error);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    }).select('+password +refreshToken');
    if (!user) {
      return next(new ErrorResponse('Invalid or expired token', 400));
    }
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    await sendTokenResponse(user, 200, res, true);
  } catch (error) {
    next(error);
  }
};
