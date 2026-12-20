import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import User from '../models/User.js';
import { connectDatabase } from '../config/db.js';

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env') });

async function seedAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set.');
  }

  const name = ADMIN_NAME.trim();
  const email = ADMIN_EMAIL.trim().toLowerCase();
  if (name.length < 2 || name.length > 80) {
    throw new Error('ADMIN_NAME must be between 2 and 80 characters.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }
  if (ADMIN_PASSWORD.length < 8 || Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters and no more than 72 bytes.');
  }

  await connectDatabase();
  const existingEmail = await User.findOne({ email }).select('role');
  if (existingEmail) {
    if (existingEmail.role === 'admin') {
      console.log('The configured admin account already exists; no account was created.');
      return;
    }
    throw new Error('ADMIN_EMAIL is already used by a non-admin account.');
  }

  if (await User.exists({ role: 'admin' })) {
    throw new Error('An admin account already exists; refusing to create another.');
  }

  await User.create({ name, email, password: ADMIN_PASSWORD, role: 'admin' });
  console.log('Admin account created successfully.');
}

try {
  await seedAdmin();
} catch (error) {
  console.error(`Admin seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
