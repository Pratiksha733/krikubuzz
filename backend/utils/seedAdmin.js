import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || 'Krikbuzz Admin';

  if (!email || !password) {
    console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env to seed admin.');
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    console.error('Cannot seed admin without a valid MongoDB connection.');
    process.exit(1);
  }

  try {
    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        await existing.save();
        console.log(`Updated existing user (${email}) to admin role.`);
      } else {
        console.log(`Admin account (${email}) already exists.`);
      }
    } else {
      const hashedPassword = await bcrypt.hash(password, 12);
      await User.create({
        name,
        email,
        password: hashedPassword,
        role: 'admin',
      });
      console.log(`Admin account (${email}) created successfully.`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin().catch((err) => {
  console.error('Admin seed failed:', err.message);
  process.exit(1);
});
