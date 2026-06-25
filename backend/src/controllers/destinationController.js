const Destination = require('../models/Destination');

exports.getDestinations = async (req, res, next) => {
  try {
    const { q, location, minRating, maxRating } = req.query;
    const filter = {};
    if (q) {
      filter.$or = [
        { name: new RegExp(q, 'i') },
        { description: new RegExp(q, 'i') },
        { location: new RegExp(q, 'i') }
      ];
    }
    if (location) {
      filter.location = new RegExp(location, 'i');
    }
    if (minRating || maxRating) {
      filter.rating = {};
      if (minRating) filter.rating.$gte = Number(minRating);
      if (maxRating) filter.rating.$lte = Number(maxRating);
    }
    const destinations = await Destination.find(filter).limit(50);
    res.status(200).json({ success: true, count: destinations.length, data: destinations });
  } catch (error) {
    next(error);
  }
};

exports.getDestinationById = async (req, res, next) => {
  try {
    const destination = await Destination.findById(req.params.id)
      .populate('hotels')
      .populate('activities');
    if (!destination) {
      return res.status(404).json({ success: false, error: 'Destination not found' });
    }
    res.status(200).json({ success: true, data: destination });
  } catch (error) {
    next(error);
  }
};

exports.createDestination = async (req, res, next) => {
  try {
    const destination = await Destination.create(req.body);
    res.status(201).json({ success: true, data: destination });
  } catch (error) {
    next(error);
  }
};

exports.updateDestination = async (req, res, next) => {
  try {
    const destination = await Destination.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!destination) {
      return res.status(404).json({ success: false, error: 'Destination not found' });
    }
    res.status(200).json({ success: true, data: destination });
  } catch (error) {
    next(error);
  }
};

exports.deleteDestination = async (req, res, next) => {
  try {
    const destination = await Destination.findByIdAndDelete(req.params.id);
    if (!destination) {
      return res.status(404).json({ success: false, error: 'Destination not found' });
    }
    res.status(200).json({ success: true, message: 'Destination deleted' });
  } catch (error) {
    next(error);
  }
};
