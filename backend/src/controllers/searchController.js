const Destination = require('../models/Destination');
const Hotel = require('../models/Hotel');
const Restaurant = require('../models/Restaurant');
const Activity = require('../models/Activity');

const buildRegex = (value) => new RegExp(value, 'i');

const extractSuggestions = (items, field, limit = 8) => {
  return items
    .map((item) => item[field])
    .filter(Boolean)
    .slice(0, limit);
};

exports.searchAll = async (req, res, next) => {
  try {
    const { q, location, category, type } = req.query;
    if (!q && !location && !category) {
      return res.status(400).json({ success: false, error: 'Search query is required' });
    }

    const searchFilters = {
      destination: {
        ...(q ? { $or: [{ name: buildRegex(q) }, { description: buildRegex(q) }, { location: buildRegex(q) }] } : {}),
        ...(location ? { location: buildRegex(location) } : {})
      },
      hotel: {
        ...(q ? { $or: [{ name: buildRegex(q) }, { address: buildRegex(q) }] } : {}),
        ...(category ? { amenities: buildRegex(category) } : {}),
        ...(location ? { address: buildRegex(location) } : {})
      },
      restaurant: {
        ...(q ? { $or: [{ name: buildRegex(q) }, { address: buildRegex(q) }, { cuisine: buildRegex(q) }] } : {}),
        ...(category ? { cuisine: buildRegex(category) } : {}),
        ...(location ? { address: buildRegex(location) } : {})
      },
      activity: {
        ...(q ? { $or: [{ name: buildRegex(q) }, { description: buildRegex(q) }] } : {}),
        ...(category ? { category: buildRegex(category) } : {}),
        ...(location ? { description: buildRegex(location) } : {})
      }
    };

    const queries = [];
    const types = type ? [type] : ['destination', 'hotel', 'restaurant', 'activity'];

    if (types.includes('destination')) {
      queries.push(Destination.find(searchFilters.destination).sort({ rating: -1 }).limit(20));
    }
    if (types.includes('hotel')) {
      queries.push(Hotel.find(searchFilters.hotel).sort({ rating: -1 }).limit(20));
    }
    if (types.includes('restaurant')) {
      queries.push(Restaurant.find(searchFilters.restaurant).sort({ rating: -1 }).limit(20));
    }
    if (types.includes('activity')) {
      queries.push(Activity.find(searchFilters.activity).sort({ rating: -1 }).limit(20));
    }

    const [destinations = [], hotels = [], restaurants = [], activities = []] = await Promise.all(queries);

    const suggestions = [
      ...extractSuggestions(destinations, 'name'),
      ...extractSuggestions(hotels, 'name'),
      ...extractSuggestions(restaurants, 'name'),
      ...extractSuggestions(activities, 'name')
    ].slice(0, 12);

    const trendingSearches = [
      'Beach escapes',
      'Family-friendly hotels',
      'Adventure tours',
      'City food trips',
      'Budget stays',
      'Weekend getaways'
    ];

    res.status(200).json({
      success: true,
      count: destinations.length + hotels.length + restaurants.length + activities.length,
      suggestions,
      trending: trendingSearches,
      data: { destinations, hotels, restaurants, activities }
    });
  } catch (error) {
    next(error);
  }
};
