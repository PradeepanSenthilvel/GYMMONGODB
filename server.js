// ============================================
// server.js — Main Entry Point for the Gym Management System
// ============================================
// This is the heart of our application. It:
// 1. Loads environment variables from .env
// 2. Connects to MongoDB using Mongoose
// 3. Sets up Express middleware (JSON parser, CORS, static files)
// 4. Mounts all API routes
// 5. Seeds default admin and plans on first run
// 6. Starts the HTTP server

// ============================================
// STEP 1: Load Environment Variables
// ============================================
// dotenv reads the .env file and makes variables available via process.env
const dotenv = require('dotenv');
dotenv.config(); // Load .env file

// ============================================
// STEP 2: Import Dependencies
// ============================================
const express = require('express');   // Web framework
const mongoose = require('mongoose'); // MongoDB ODM (Object Document Mapper)
const cors = require('cors');         // Cross-Origin Resource Sharing
const path = require('path');         // File path utilities

// Import route handlers
const authRoutes = require('./routes/auth');
const memberRoutes = require('./routes/members');
const planRoutes = require('./routes/plans');
const paymentRoutes = require('./routes/payments');
const attendanceRoutes = require('./routes/attendance');
const dashboardRoutes = require('./routes/dashboard');

// ============================================
// STEP 3: Create Express Application
// ============================================
const app = express();

// ============================================
// STEP 4: Configure Middleware
// ============================================

// Parse incoming JSON request bodies
// This allows us to access req.body in our routes
app.use(express.json());

// Parse URL-encoded form data
app.use(express.urlencoded({ extended: true }));

// Enable CORS — allows requests from different origins (useful for development)
app.use(cors());

// Serve static files from the 'public' directory
// This is where our HTML, CSS, and JavaScript files live
// When you visit http://localhost:3000, it serves public/index.html
app.use(express.static(path.join(__dirname, 'public')));

// ============================================
// STEP 5: Mount API Routes
// ============================================
// Each route group is mounted at a specific URL prefix
// For example, authRoutes handles anything starting with /api/auth

app.use('/api/auth', authRoutes);           // Authentication (login, register)
app.use('/api/members', memberRoutes);       // Member management (CRUD)
app.use('/api/plans', planRoutes);           // Subscription plans (CRUD)
app.use('/api/payments', paymentRoutes);     // Payment tracking (CRUD)
app.use('/api/attendance', attendanceRoutes); // Attendance tracking
app.use('/api/dashboard', dashboardRoutes);   // Dashboard analytics

// ============================================
// STEP 6: Serve HTML Pages for Non-API Routes
// ============================================
// This ensures that when users navigate to different pages,
// the correct HTML file is served

// Catch-all for any non-API routes — serve the index page
// (SPA-like behavior for static HTML files)
app.get('*', (req, res) => {
    // Check if the requested file exists in public directory
    const filePath = path.join(__dirname, 'public', req.path);
    res.sendFile(filePath, (err) => {
        if (err) {
            // If file not found, serve main index.html
            res.sendFile(path.join(__dirname, 'public', 'index.html'));
        }
    });
});

// ============================================
// STEP 7: Connect to MongoDB
// ============================================
// Mongoose connects to your MongoDB server.
// The connection URI comes from the .env file.
// 
// To use MongoDB Compass to view the database:
// 1. Open MongoDB Compass
// 2. In the connection string field, enter: mongodb://localhost:27017/gym_management
// 3. Click "Connect"
// 4. You will see the 'gym_management' database with all collections

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/gym_management';
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
mongoose.connect(MONGODB_URI)
    .then(async () => {
        console.log('');
        console.log('╔══════════════════════════════════════════════════════════╗');
        console.log('║  ✅ MongoDB Connected Successfully!                     ║');
        console.log(`║  📦 Database: gym_management                            ║`);
        console.log(`║  🔗 URI: ${MONGODB_URI.substring(0, 44)}...  ║`);
        console.log('╚══════════════════════════════════════════════════════════╝');
        console.log('');

        // Seed default data on first run
        await seedDatabase();

        // ============================================
        // STEP 8: Start the Server
        // ============================================
        app.listen(PORT, () => {
            console.log('╔══════════════════════════════════════════════════════════╗');
            console.log(`║  🚀 FitForge Gym Server Running on Port ${PORT}            ║`);
            console.log(`║  🌐 Open: http://localhost:${PORT}                        ║`);
            console.log(`║  👨‍💼 Admin: http://localhost:${PORT}/admin/index.html       ║`);
            console.log('╠══════════════════════════════════════════════════════════╣');
            console.log('║  📊 MongoDB Compass Connection:                         ║');
            console.log('║  mongodb://localhost:27017/gym_management                ║');
            console.log('╠══════════════════════════════════════════════════════════╣');
            console.log('║  🔑 Default Admin Login:                                ║');
            console.log('║  Email: admin@gym.com | Password: admin123              ║');
            console.log('╚══════════════════════════════════════════════════════════╝');
            console.log('');
        });
    })
    .catch((error) => {
        console.error('');
        console.error('╔══════════════════════════════════════════════════════════╗');
        console.error('║  ❌ MongoDB Connection Failed!                          ║');
        console.error('╠══════════════════════════════════════════════════════════╣');
        console.error('║  Make sure MongoDB is installed and running:             ║');
        console.error('║  1. Install MongoDB Community Server                    ║');
        console.error('║  2. Start MongoDB service (mongod)                      ║');
        console.error('║  3. Install MongoDB Compass (optional, for GUI)         ║');
        console.error('╚══════════════════════════════════════════════════════════╝');
        console.error('');
        console.error('Error details:', error.message);
        process.exit(1); // Exit with error code
    });

// ============================================
// SEED DATABASE — Create default admin and plans
// ============================================
// This function runs once when the server starts.
// It creates a default admin user and subscription plans
// if they don't already exist in the database.
async function seedDatabase() {
    try {
        const User = require('./models/User');
        const Plan = require('./models/Plan');
        const Member = require('./models/Member');

        // ---- Seed Admin User ----
        // Check if admin already exists to avoid duplicates
        const adminExists = await User.findOne({ email: 'admin@gym.com' });

        if (!adminExists) {
            // CREATE operation — Insert admin user
            const admin = await User.create({
                name: 'Admin',
                email: 'admin@gym.com',
                password: 'admin123', // Will be hashed by pre-save hook
                role: 'admin',
                phone: '9876543210'
            });

            // Create admin's member profile too
            await Member.create({
                userId: admin._id,
                status: 'active'
            });

            console.log('  ✅ Default admin user created (admin@gym.com / admin123)');
        } else {
            console.log('  ℹ️  Admin user already exists');
        }

        // ---- Seed Subscription Plans ----
        const planCount = await Plan.countDocuments();

        if (planCount === 0) {
            // CREATE operation — Insert multiple plans at once using insertMany()
            // insertMany() is more efficient than creating documents one by one
            const plans = await Plan.insertMany([
                {
                    name: 'Basic',
                    price: 499,
                    duration: 1,
                    tier: 'basic',
                    description: 'Perfect for beginners. Access to basic gym equipment and facilities.',
                    features: [
                        'Access to gym floor',
                        'Locker room access',
                        'Basic equipment usage',
                        'Open during regular hours',
                        'Fitness assessment'
                    ],
                    maxMembers: 100
                },
                {
                    name: 'Standard',
                    price: 999,
                    duration: 3,
                    tier: 'standard',
                    description: 'Great value for regular gym-goers. Includes group classes.',
                    features: [
                        'Everything in Basic',
                        'Group fitness classes',
                        'Cardio zone access',
                        'Nutrition consultation',
                        'Progress tracking',
                        'Extended hours access'
                    ],
                    maxMembers: 75
                },
                {
                    name: 'Premium',
                    price: 1999,
                    duration: 6,
                    tier: 'premium',
                    description: 'The ultimate gym experience with personal training sessions.',
                    features: [
                        'Everything in Standard',
                        'Personal trainer (2x/week)',
                        'Swimming pool access',
                        'Sauna & steam room',
                        'Diet plan customization',
                        'Priority booking',
                        '24/7 gym access'
                    ],
                    maxMembers: 50
                },
                {
                    name: 'VIP Elite',
                    price: 4999,
                    duration: 12,
                    tier: 'vip',
                    description: 'Exclusive membership with premium perks and personal attention.',
                    features: [
                        'Everything in Premium',
                        'Dedicated personal trainer',
                        'Private workout area',
                        'Spa & massage sessions',
                        'Supplement consultation',
                        'Guest passes (2/month)',
                        'Priority parking',
                        'Exclusive member events',
                        'Free merchandise'
                    ],
                    maxMembers: 20
                }
            ]);

            console.log(`  ✅ ${plans.length} subscription plans seeded successfully`);
        } else {
            console.log(`  ℹ️  ${planCount} plans already exist`);
        }

    } catch (error) {
        console.error('  ⚠️  Seeding error:', error.message);
    }
}

// ============================================
// GRACEFUL SHUTDOWN — Close MongoDB connection on exit
// ============================================
process.on('SIGINT', async () => {
    console.log('\n🔌 Shutting down server...');
    await mongoose.connection.close(); // Close MongoDB connection
    console.log('📦 MongoDB connection closed.');
    process.exit(0);
});
