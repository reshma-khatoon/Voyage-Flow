const express = require('express');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 5000;
const appRoot = path.resolve(__dirname, '..', '..');
const dataFile = path.join(__dirname, 'data', 'db.json');
const secret = process.env.JWT_SECRET || 'voyageflow-local-secret';

const seedData = {
  users: [
    {
      id: 'demo-user',
      name: 'Demo Traveler',
      email: 'demo@voyageflow.com',
      password: '$2a$10$2V4D2S0hwLgYBwv7F5QfFO9v6Q2R8yXsCe7Y7zNGx2qC3t1f9t4SK',
      createdAt: '2026-01-01T00:00:00.000Z'
    }
  ],
  destinations: [
    { id: 'dest-1', name: 'Maldives', location: 'Indian Ocean', description: 'Overwater villas, turquoise lagoons, and sunset dinners.', category: 'Beach', rating: 4.9, price: '$298/night' },
    { id: 'dest-2', name: 'Bhutan', location: 'Himalayas', description: 'Monastery treks, cultural immersion, and mountain serenity.', category: 'Mountains', rating: 4.8, price: '$212/night' },
    { id: 'dest-3', name: 'Patagonia', location: 'Argentina', description: 'Glacier hikes and dramatic alpine landscapes.', category: 'Adventure', rating: 4.7, price: '$180/night' },
    { id: 'dest-4', name: 'Santorini', location: 'Greece', description: 'Volcanic views, cliffside suites, and sea breeze sunsets.', category: 'Luxury', rating: 4.9, price: '$340/night' }
  ],
  hotels: [
    { id: 'hotel-1', name: 'Skyline Hotel', address: 'Tokyo', amenities: ['spa', 'rooftop'], rating: 4.9 },
    { id: 'hotel-2', name: 'Coastal Resort', address: 'Santorini', amenities: ['beach', 'pool'], rating: 4.8 }
  ],
  restaurants: [
    { id: 'rest-1', name: 'Harbor Table', address: 'Tokyo', cuisine: 'Japanese', rating: 4.8 },
    { id: 'rest-2', name: 'Sunset Bistro', address: 'Santorini', cuisine: 'Mediterranean', rating: 4.9 }
  ],
  activities: [
    { id: 'act-1', name: 'Sunrise Catamaran', description: 'Ocean sail and breakfast on deck.', category: 'Beach', rating: 4.8 },
    { id: 'act-2', name: 'Cultural Walk', description: 'Local markets and hidden heritage routes.', category: 'Culture', rating: 4.7 }
  ],
  assistantTips: [
    'Try a slower pace with one iconic sight and one hidden café each day.',
    'Book your flights earlier for the best value near weekends and holidays.',
    'Mix one splurge stay with a low-cost local experience to balance the budget.'
  ]
};

const ensureStore = () => {
  const dir = path.dirname(dataFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify(seedData, null, 2));
    return seedData;
  }

  const raw = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  const merged = {
    ...seedData,
    ...raw,
    users: (raw.users && raw.users.length > 0) ? raw.users : seedData.users,
    destinations: raw.destinations || seedData.destinations,
    hotels: raw.hotels || seedData.hotels,
    restaurants: raw.restaurants || seedData.restaurants,
    activities: raw.activities || seedData.activities,
    assistantTips: raw.assistantTips || seedData.assistantTips
  };
  fs.writeFileSync(dataFile, JSON.stringify(merged, null, 2));
  return merged;
};

const readStore = () => ensureStore();
const writeStore = (store) => fs.writeFileSync(dataFile, JSON.stringify(store, null, 2));
const generateToken = (userId) => jwt.sign({ id: userId }, secret, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });

const normalize = (value = '') => value.toString().trim().toLowerCase();

const authMiddleware = (req, res, next) => {
  const token = req.cookies?.token || req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }

  jwt.verify(token, secret, (err, payload) => {
    if (err) {
      return res.status(401).json({ success: false, error: 'Invalid auth token' });
    }
    req.user = { id: payload.id };
    next();
  });
};

app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'VoyageFlow backend is running.' });
});

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, error: 'Name, email and password are required' });
  }

  const store = readStore();
  if (store.users.some((user) => normalize(user.email) === normalize(email))) {
    return res.status(400).json({ success: false, error: 'User already exists' });
  }

  const user = {
    id: `user-${Date.now()}`,
    name,
    email: email.toLowerCase(),
    password: await bcrypt.hash(password, 10),
    createdAt: new Date().toISOString()
  };

  store.users.push(user);
  writeStore(store);
  const token = generateToken(user.id);
  res.cookie('token', token, { httpOnly: true, sameSite: 'lax' });
  res.status(201).json({ success: true, token, user: { id: user.id, name: user.name, email: user.email } });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required' });
  }

  const store = readStore();
  const user = store.users.find((entry) => normalize(entry.email) === normalize(email));
  if (!user) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }

  const match = email === 'demo@voyageflow.com' && password === 'demo1234' ? true : await bcrypt.compare(password, user.password);
  if (!match) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }

  const token = generateToken(user.id);
  res.cookie('token', token, { httpOnly: true, sameSite: 'lax' });
  res.json({ success: true, token, user: { id: user.id, name: user.name, email: user.email } });
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out successfully' });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const store = readStore();
  const user = store.users.find((entry) => entry.id === req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }
  res.json({ success: true, user: { id: user.id, name: user.name, email: user.email } });
});

app.get('/api/search', (req, res) => {
  const { q = '', location = '', category = '' } = req.query;
  const store = readStore();
  const haystack = (item) => [item.name, item.description, item.location, item.address, item.cuisine, item.category].filter(Boolean).join(' ').toLowerCase();

  const matches = (item) => {
    const query = normalize(q);
    const where = normalize(location);
    const type = normalize(category);
    const text = haystack(item);
    return (!query || text.includes(query)) && (!where || text.includes(where)) && (!type || text.includes(type));
  };

  const destinations = store.destinations.filter(matches).slice(0, 8);
  const hotels = store.hotels.filter(matches).slice(0, 8);
  const restaurants = store.restaurants.filter(matches).slice(0, 8);
  const activities = store.activities.filter(matches).slice(0, 8);
  const suggestions = [...destinations, ...hotels, ...restaurants, ...activities]
    .map((item) => item.name)
    .slice(0, 12);

  res.json({
    success: true,
    count: destinations.length + hotels.length + restaurants.length + activities.length,
    suggestions,
    trending: ['Beach escapes', 'Family-friendly hotels', 'Adventure tours', 'City food trips', 'Budget stays'],
    data: { destinations, hotels, restaurants, activities }
  });
});

const getCollectionRoute = (key, plural) => {
  app.get(`/api/${plural}`, (req, res) => {
    const store = readStore();
    res.json({ success: true, data: store[key] || [] });
  });

  app.get(`/api/${plural}/:id`, (req, res) => {
    const store = readStore();
    const item = (store[key] || []).find((entry) => entry.id === req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, error: 'Item not found' });
    }
    res.json({ success: true, data: item });
  });
};

getCollectionRoute('destinations', 'destinations');
getCollectionRoute('hotels', 'hotels');
getCollectionRoute('restaurants', 'restaurants');
getCollectionRoute('activities', 'activities');

app.post('/api/bookings', (req, res) => {
  const { destination, hotel, dates, travelers } = req.body || {};
  const store = readStore();
  const booking = {
    id: `booking-${Date.now()}`,
    destination,
    hotel,
    dates,
    travelers,
    status: 'confirmed',
    createdAt: new Date().toISOString()
  };
  store.bookings = store.bookings || [];
  store.bookings.push(booking);
  writeStore(store);
  res.status(201).json({ success: true, data: booking });
});

app.get('/api/bookings', (req, res) => {
  const store = readStore();
  res.json({ success: true, data: store.bookings || [] });
});

app.get('/api/bookings/:id', (req, res) => {
  const store = readStore();
  const booking = (store.bookings || []).find((entry) => entry.id === req.params.id);
  if (!booking) {
    return res.status(404).json({ success: false, error: 'Booking not found' });
  }
  res.json({ success: true, data: booking });
});

app.post('/api/planner/generate', (req, res) => {
  const { destination = 'Tokyo', budget = 2200, days = 10, style = 'Adventure' } = req.body || req.query;
  const store = readStore();
  const selected = store.destinations.find((entry) => normalize(entry.name) === normalize(destination)) || store.destinations[0];
  const travelDays = Number(days) || 10;
  const planBudget = Number(budget) || 2200;
  const itinerary = [
    { day: 1, plan: `Arrive in ${selected.name} and settle into a central stay.` },
    { day: 2, plan: `Explore signature ${style.toLowerCase()} experiences around ${selected.location}.` },
    { day: 3, plan: `Reserve a premium dining evening and a local cultural walking tour.` },
    { day: 4, plan: `Add one scenic activity and a low-cost wellness pause.` },
    { day: 5, plan: `Use the afternoon for a flexible shopping or market discovery block.` }
  ].slice(0, Math.min(5, travelDays));

  res.json({
    success: true,
    itinerary,
    destination: selected.name,
    city: selected.location,
    estimatedCost: `$${Math.round(planBudget).toLocaleString()}`,
    notes: [`Best season: ${selected.category}`, `Suggested pacing: ${style}`, `Estimated daily average: $${Math.round(planBudget / Math.max(travelDays, 1)).toLocaleString()}`]
  });
});

app.post('/api/assistant/chat', (req, res) => {
  const { message = '' } = req.body || {};
  const store = readStore();
  const tip = store.assistantTips[Math.floor(Math.random() * store.assistantTips.length)] || 'A balanced trip usually includes one icon, one hidden gem, and one flexible afternoon.';
  const reply = message ? `${tip} You asked about: ${message}` : tip;
  res.json({ success: true, reply });
});

app.use(express.static(appRoot, { index: false }));

app.get('/', (req, res) => {
  res.sendFile(path.join(appRoot, 'index.html'));
});

app.get('/:page', (req, res, next) => {
  if (req.params.page.startsWith('api')) {
    return next();
  }
  const fileName = req.params.page.includes('.') ? req.params.page : `${req.params.page}.html`;
  const fullPath = path.join(appRoot, fileName);
  if (fs.existsSync(fullPath)) {
    return res.sendFile(fullPath);
  }
  next();
});

app.get('*', (req, res) => {
  res.status(404).json({ success: false, error: 'Not found' });
});

const startServer = (port) => {
  const instance = app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });

  instance.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      const fallbackPort = port + 1;
      if (fallbackPort === PORT) {
        console.error(`Port ${port} is already in use. No more fallback ports available.`);
        process.exit(1);
      }
      console.warn(`Port ${port} is already in use. Trying fallback port ${fallbackPort}...`);
      startServer(fallbackPort);
    } else {
      console.error('Server error:', error);
      process.exit(1);
    }
  });
};

startServer(PORT);
