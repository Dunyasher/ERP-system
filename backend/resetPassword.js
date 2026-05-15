const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const URI = 'mongodb://localhost:27017/education-erp';

async function reset() {
  await mongoose.connect(URI);
  
  const db = mongoose.connection.db;
  const users = db.collection('users');
  
  const newPassword = await bcrypt.hash('password123', 10);
  const result = await users.updateOne({ email: 'abubakar@gmail.com' }, { $set: { password: newPassword } });
  
  if (result.matchedCount > 0) {
    console.log('Password reset successfully for abubakar@gmail.com to: password123');
  } else {
    console.log('User not found');
  }
  
  process.exit(0);
}

reset().catch(console.error);
