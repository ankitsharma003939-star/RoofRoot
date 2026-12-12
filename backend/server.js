require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const ensureSampleData = require('./sampleData');

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

// These three small models are the app's MongoDB collections.
const User = mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['customer', 'restaurant', 'admin'], default: 'customer' },
}, { timestamps: true }));

const Food = mongoose.model('Food', new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  location: { type: String, required: true, trim: true },
  image: { type: String, default: '' },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sellerName: { type: String, required: true },
  available: { type: Boolean, default: true },
}, { timestamps: true }));

const Order = mongoose.model('Order', new mongoose.Schema({
  food: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', required: true },
  foodName: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, default: 1 },
  totalPrice: { type: Number, required: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  buyerName: { type: String, required: true },
}, { timestamps: true }));

// Read the signed-in user from the token sent by the website.
function requireLogin(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'Please sign in first.' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Your session expired. Please sign in again.' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: 'This section is not available for your account.' });
    next();
  };
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

// Create an account or sign into an existing one.
app.post('/api/auth/:action', async (req, res) => {
  try {
    const { action } = req.params;
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || password.length < 6) {
      return res.status(400).json({ message: 'Enter an email and a password with at least 6 characters.' });
    }

    let user;
    if (action === 'register') {
      const name = String(req.body.name || '').trim();
      const role = ['customer', 'restaurant'].includes(req.body.role) ? req.body.role : 'customer';
      if (!name) return res.status(400).json({ message: 'Enter your name.' });
      if (await User.findOne({ email })) return res.status(409).json({ message: 'That email already has an account.' });
      user = await User.create({ name, email, role, password: await bcrypt.hash(password, 10) });
    } else if (action === 'login') {
      user = await User.findOne({ email });
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: 'Email or password is incorrect.' });
      }
    } else {
      return res.status(404).json({ message: 'Page not found.' });
    }

    const token = jwt.sign({ id: user._id.toString(), name: user.name, role: user.role || 'customer' }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role || 'customer' } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'That email already has an account.' });
    console.error(error);
    res.status(500).json({ message: 'Could not complete sign in. Please try again.' });
  }
});

// Anyone can browse meals. Signed-in members can post and order meals.
app.get('/api/foods', async (_req, res) => {
  const foods = await Food.find({ available: true }).sort({ createdAt: -1 });
  res.json(foods);
});

app.get('/api/foods/mine', requireLogin, requireRole('restaurant', 'admin'), async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { seller: req.user.id };
  res.json(await Food.find(filter).sort({ createdAt: -1 }));
});

app.post('/api/foods', requireLogin, requireRole('restaurant', 'admin'), async (req, res) => {
  try {
    const { name, description, price, location, image } = req.body;
    if (!name || !location || !Number.isFinite(Number(price)) || Number(price) < 0) {
      return res.status(400).json({ message: 'Add a food name, location, and valid price.' });
    }
    const food = await Food.create({ name, description, price: Number(price), location, image, seller: req.user.id, sellerName: req.user.name });
    res.status(201).json(food);
  } catch (error) {
    res.status(400).json({ message: 'Could not add this food. Check the details and try again.' });
  }
});

app.post('/api/orders', requireLogin, requireRole('customer'), async (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  if (!items.length) return res.status(400).json({ message: 'Your cart is empty.' });
  const orders = [];
  for (const item of items) {
    const quantity = Math.max(1, Math.min(20, Number(item.quantity) || 1));
    const food = await Food.findOne({ _id: item.foodId, available: true });
    if (!food) return res.status(404).json({ message: 'A dish in your cart is no longer available.' });
    orders.push({ food: food._id, foodName: food.name, price: food.price, quantity, totalPrice: food.price * quantity, buyer: req.user.id, buyerName: req.user.name });
  }
  const savedOrders = await Order.insertMany(orders);
  res.status(201).json({ message: 'Order placed!', orders: savedOrders });
});

app.get('/api/orders/mine', requireLogin, requireRole('customer'), async (req, res) => {
  const orders = await Order.find({ buyer: req.user.id }).sort({ createdAt: -1 });
  res.json(orders);
});

app.get('/api/admin/summary', requireLogin, requireRole('admin'), async (_req, res) => {
  const [customers, restaurants, dishes, orders] = await Promise.all([
    User.countDocuments({ role: 'customer' }), User.countDocuments({ role: 'restaurant' }),
    Food.countDocuments(), Order.countDocuments(),
  ]);
  res.json({ customers, restaurants, dishes, orders });
});

app.get('/api/admin/orders', requireLogin, requireRole('admin'), async (_req, res) => {
  res.json(await Order.find().sort({ createdAt: -1 }).limit(100));
});

app.get('/api/admin/foods', requireLogin, requireRole('admin'), async (_req, res) => {
  res.json(await Food.find().sort({ createdAt: -1 }));
});

app.delete('/api/admin/foods/:foodId', requireLogin, requireRole('admin'), async (req, res) => {
  await Food.findByIdAndDelete(req.params.foodId);
  res.json({ message: 'Dish removed.' });
});

const port = process.env.PORT || 5002;
mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    if (process.env.NODE_ENV !== 'production') await ensureSampleData(User, Food);
    app.listen(port, () => console.log(`foodieWe API ready at http://localhost:${port}`));
    if (process.env.NODE_ENV !== 'production') console.log('Demo account and sample meals are ready.');
  })
  .catch((error) => { console.error('MongoDB connection failed:', error.message); process.exit(1); });
