const mongoose = require('mongoose');

mongoose.connect('mongodb://127.0.0.1:27017/house_rent_app')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.log(err));

const houseSchema = new mongoose.Schema({
  rent: Number,
  location: String,
  description: String,
  contact: String,
  image: String, // New field to store image path (like '/uploads/xyz.jpg')
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  postedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('House', houseSchema);
