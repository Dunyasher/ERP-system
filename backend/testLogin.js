const mongoose = require('mongoose');

// Need to load the TS model
require('ts-node').register({ transpileOnly: true });
const User = require('./src/models/User').default;

const URI = 'mongodb://localhost:27017/education-erp';

async function testLogin() {
  await mongoose.connect(URI);
  
  const email = 'abubakar@gmail.com';
  const password = 'password123';
  
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    console.log('User not found by Mongoose model');
  } else {
    console.log('User found:', user.email);
    console.log('Password hash in DB:', user.password);
    const isMatch = await user.comparePassword(password);
    console.log('Password match?', isMatch);
    console.log('Is Active?', user.isActive);
  }
  
  process.exit(0);
}

testLogin().catch(console.error);
