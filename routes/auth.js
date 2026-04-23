// ============================================
// routes/auth.js — Authentication Routes
// ============================================
// These routes handle user registration, login, and profile management.
// They demonstrate MongoDB Create and Read operations with JWT tokens.

const express = require('express');
const router = express.Router();       // Create a new Express router
const jwt = require('jsonwebtoken');    // For creating JWT tokens
const User = require('../models/User');     // User model
const Member = require('../models/Member'); // Member model
const { protect } = require('../middleware/auth'); // Auth middleware

// ============================================
// HELPER — Generate JWT Token
// ============================================
// Creates a signed JWT token containing the user's ID.
// The token expires in 30 days.
const generateToken = (id) => {
    return jwt.sign(
        { id },                          // Payload: user's MongoDB _id
        process.env.JWT_SECRET,          // Secret key from .env
        { expiresIn: '30d' }             // Token expires in 30 days
    );
};

// ============================================
// POST /api/auth/register — Register a New User
// ============================================
// Creates a new user account AND a member profile in MongoDB.
// Demonstrates: Document creation, references between collections
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;

        // Check if a user with this email already exists
        // MongoDB query: findOne() returns null if no match
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'An account with this email already exists.'
            });
        }

        // CREATE operation — Insert a new User document into MongoDB
        // The pre-save hook will automatically hash the password
        const user = await User.create({
            name,
            email,
            password,
            phone: phone || ''
        });

        // CREATE operation — Also create a Member profile linked to this user
        // The userId field references the User document (like a foreign key)
        await Member.create({
            userId: user._id // Link member to the user via ObjectId reference
        });

        // Generate JWT token for immediate login after registration
        const token = generateToken(user._id);

        // Send back the user data and token
        res.status(201).json({
            success: true,
            message: 'Registration successful! Welcome to FitForge Gym.',
            data: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token // Client stores this token for future requests
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Registration failed. Please try again.',
            error: error.message
        });
    }
});

// ============================================
// POST /api/auth/login — User Login
// ============================================
// Authenticates a user by email and password.
// Demonstrates: MongoDB query with select(), instance methods
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide both email and password.'
            });
        }

        // READ operation — Find user by email
        // .select('+password') overrides the schema's select: false to include password
        const user = await User.findOne({ email }).select('+password');

        // If no user found with this email
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        // Compare the entered password with the hashed password in MongoDB
        // Uses the matchPassword instance method defined in the User model
        const isMatch = await user.matchPassword(password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        // Generate JWT token
        const token = generateToken(user._id);

        // Send back user data and token
        res.json({
            success: true,
            message: 'Login successful!',
            data: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                joinDate: user.joinDate,
                token
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Login failed. Please try again.',
            error: error.message
        });
    }
});

// ============================================
// GET /api/auth/me — Get Current User Profile
// ============================================
// Returns the currently authenticated user's profile.
// Protected route — requires valid JWT token.
// Demonstrates: populate() to join data from referenced collections
router.get('/me', protect, async (req, res) => {
    try {
        // READ operation — Find user by ID (from JWT token)
        const user = await User.findById(req.user._id);

        // Also find the member profile and populate the plan details
        // populate() is like a JOIN in SQL — it replaces the planId ObjectId
        // with the actual Plan document data
        const member = await Member.findOne({ userId: req.user._id })
            .populate('planId'); // Replace planId with full Plan document

        res.json({
            success: true,
            data: {
                user,
                member
            }
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch profile.',
            error: error.message
        });
    }
});

// ============================================
// PUT /api/auth/profile — Update User Profile
// ============================================
// Updates the authenticated user's profile information.
// Demonstrates: MongoDB update operations, findByIdAndUpdate()
router.put('/profile', protect, async (req, res) => {
    try {
        const { name, phone, emergencyContact, healthInfo, goals } = req.body;

        // UPDATE operation — Update the User document
        // findByIdAndUpdate() finds a document by _id and updates it
        // { new: true } returns the updated document instead of the old one
        // { runValidators: true } runs schema validators on the update
        const user = await User.findByIdAndUpdate(
            req.user._id,
            { name, phone },
            { new: true, runValidators: true }
        );

        // UPDATE operation — Update the Member profile too
        const member = await Member.findOneAndUpdate(
            { userId: req.user._id }, // Find by userId
            { emergencyContact, healthInfo, goals },
            { new: true, runValidators: true }
        ).populate('planId');

        res.json({
            success: true,
            message: 'Profile updated successfully!',
            data: { user, member }
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update profile.',
            error: error.message
        });
    }
});

// Export the router
module.exports = router;
