const TravelPackage = require('../models/TravelPackage');

exports.getPackages = async (req, res, next) => {
  try {
    const { q, destination, minPrice, maxPrice, availability } = req.query;
    const filter = {};
    if (q) {
      filter.$text = { $search: q };
    }
    if (destination) filter.destination = destination;
    if (availability !== undefined) filter.availability = availability === 'true';
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    const packages = await TravelPackage.find(filter).limit(50).populate('destination');
    res.status(200).json({ success: true, count: packages.length, data: packages });
  } catch (error) {
    next(error);
  }
};

exports.getPackageById = async (req, res, next) => {
  try {
    const packageItem = await TravelPackage.findById(req.params.id).populate('destination');
    if (!packageItem) {
      return res.status(404).json({ success: false, error: 'Package not found' });
    }
    res.status(200).json({ success: true, data: packageItem });
  } catch (error) {
    next(error);
  }
};

exports.createPackage = async (req, res, next) => {
  try {
    const packageItem = await TravelPackage.create(req.body);
    res.status(201).json({ success: true, data: packageItem });
  } catch (error) {
    next(error);
  }
};

exports.updatePackage = async (req, res, next) => {
  try {
    const packageItem = await TravelPackage.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('destination');
    if (!packageItem) {
      return res.status(404).json({ success: false, error: 'Package not found' });
    }
    res.status(200).json({ success: true, data: packageItem });
  } catch (error) {
    next(error);
  }
};

exports.deletePackage = async (req, res, next) => {
  try {
    const packageItem = await TravelPackage.findByIdAndDelete(req.params.id);
    if (!packageItem) {
      return res.status(404).json({ success: false, error: 'Package not found' });
    }
    res.status(200).json({ success: true, message: 'Package deleted' });
  } catch (error) {
    next(error);
  }
};
