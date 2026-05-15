const mongoose = require('mongoose');

const URI = 'mongodb://localhost:27017/education-erp';

async function check() {
  await mongoose.connect(URI);
  
  const db = mongoose.connection.db;
  const users = db.collection('users');
  
  const allUsers = await users.find({ email: 'abubakar@gmail.com' }).toArray();
  console.log(`Found ${allUsers.length} users with email abubakar@gmail.com:`);
  
  for (const u of allUsers) {
    console.log(`- ID: ${u._id}, Role: ${u.role}, collegeId: ${u.collegeId}, password: ${u.password ? 'set' : 'not set'}`);
  }
  
  process.exit(0);
}

check().catch(console.error);
