/**
 * Seed script to create a default admin user.
 * Run: node scripts/seed-admin.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../src/models/User');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@civicconnect.local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123';
const ADMIN_NAME = process.env.ADMIN_NAME || 'System Admin';

async function seedAdmin() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB connected');

        const existing = await User.findOne({ email: ADMIN_EMAIL });
        if (existing) {
            if (existing.role === 'admin') {
                console.log('Admin user already exists:', ADMIN_EMAIL);
                console.log('Use these credentials to login.');
            } else {
                existing.role = 'admin';
                existing.password = ADMIN_PASSWORD;
                await existing.save();
                console.log('Updated existing user to admin:', ADMIN_EMAIL);
            }
        } else {
            await User.create({
                email: ADMIN_EMAIL,
                password: ADMIN_PASSWORD,
                name: ADMIN_NAME,
                role: 'admin',
            });
            console.log('Admin user created successfully');
        }

        console.log('\n--- Admin Login Credentials ---');
        console.log('Email:', ADMIN_EMAIL);
        console.log('Password:', ADMIN_PASSWORD);
        console.log('-------------------------------\n');

        process.exit(0);
    } catch (err) {
        console.error('Seed failed:', err.message);
        process.exit(1);
    }
}

seedAdmin();
