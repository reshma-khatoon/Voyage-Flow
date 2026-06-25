const express = require('express');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');

require('dotenv').config();

const DB_PATH = path.join(__dirname, 'data', 'db.json');
const PORT = parseInt(process.env.PORT, 10) || 5000;

const ensureDb = () => {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DB_PATH)) fs.writeFileSync(DB_PATH, JSON.stringify({ users: [] }, null, 2));
};

const readDb = () => JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const writeDb = (data) => fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));

ensureDb();

const app = express();
app.use(express.json());
app.use(cookieParser());

const generateToken = (userId) => jwt.sign({ id: userId }, process.env.JWT_SECRET || 'devsecret', { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });

app.get('/', (req, res) => res.json({ message: 'VoyageFlow mock backend running' }));

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ success: false, error: 'Name, email and password are required' });
  const db = readDb();
  if (db.users.find(u => u.email === email)) return res.status(400).json({ success: false, error: 'User already exists' });
  const hashed = await bcrypt.hash(password, 10);
  const user = { id: Date.now().toString(), name, email, password: hashed, isVerified: true };
  db.users.push(user);
  writeDb(db);
  const token = generateToken(user.id);
  res.cookie('token', token, { httpOnly: true });
  res.status(201).json({ success: true, token, user: { id: user.id, name: user.name, email: user.email } });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, error: 'Email and password are required' });
  const db = readDb();
  const user = db.users.find(u => u.email === email);
  if (!user) return res.status(401).json({ success: false, error: 'Invalid credentials' });
  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ success: false, error: 'Invalid credentials' });
  const token = generateToken(user.id);
  res.cookie('token', token, { httpOnly: true });
  res.json({ success: true, token, user: { id: user.id, name: user.name, email: user.email } });
});

app.listen(PORT, () => console.log(`Mock server running on port ${PORT}`));
