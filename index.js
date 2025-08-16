const express = require('express');
const mongoose = require('mongoose');

const path = require('path');
const multer = require('multer');
const session = require('express-session');

const User = require('./models/user');
const House = require('./models/House');



const app = express();

// Connect to MongoDB


// Middleware
app.set('view engine', 'ejs');

app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Session setup
app.use(session({
  secret: 'hello',
  resave: false,
  saveUninitialized: true
}));

// Multer setup
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

// Routes

// Register
app.get('/',(req,res)=>{
  res.render('home')
})

app.get('/register',(req,res)=>{
  res.render('register')
})

app.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  const existingUser = await User.findOne({ email });
  if (existingUser) return res.send('User already exists. <a href="/login">Login</a>');
  await User.create({ name, email, password });
  res.redirect('/login');
});

// Login
app.get('/login', (req, res) => {
  res.render('login');
});

app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email, password });
  if (!user) return res.send('Invalid credentials. <a href="/login">Try again</a>');
  req.session.userId = user._id;
  res.redirect('/choose-role');
});

// Choose Role
app.get('/choose-role', (req, res) => {
  res.render('choose-role');
});

app.post('/choose-role', (req, res) => {
  const { role } = req.body;
  if (role === 'owner') res.redirect('/add-house');
  else if (role === 'buyer') res.redirect('/houses');
  else res.send('Invalid role selected');
});

// Add House
app.get('/add-house', (req, res) => {
  res.render('add-house');
});

app.post('/add-house', upload.single('image'), async (req, res) => {
  const { rent, location, description, contact } = req.body;
  const image = req.file ? '/uploads/' + req.file.filename : '';
  const ownerId = req.session.userId || null;
  await House.create({ rent, location, description, contact, image, ownerId });
  res.redirect('/houses');
});

// View Houses + Search
app.get('/houses', async (req, res) => {
  const search = req.query.location; 
  let houses;
  if (search) {
    const regex = new RegExp(search, 'i');
    houses = await House.find({ location: regex });
  } else {
    houses = await House.find();
  }
  res.render('houses', { houses, search: search || '', userId: req.session.userId });

});

// Delete House - only owner can delete
app.post('/delete-house/:id', async (req, res) => {
  const house = await House.findById(req.params.id);
  if (!house) return res.send('House not found');
  if (!req.session.userId || house.ownerId.toString() !== req.session.userId) {
    return res.status(403).send('Unauthorized access');
  }
  await House.findByIdAndDelete(req.params.id);
  res.redirect('/houses');
});
app.get('/my-houses', async (req, res) => {
  if (!req.session.userId) {
    return res.redirect('/login');
  }

  const myHouses = await House.find({ ownerId: req.session.userId });
  res.render('my-houses', { myHouses });
});

app.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.send('Error logging out');
    res.redirect('/login');
  });
});


app.listen(5000, () => console.log('Server started on port 5000'));
