// ============================================
// models/User.js — User Schema for MongoDB
// ============================================
// This model stores all user accounts (both members and admins).
// It uses bcrypt to hash passwords before saving them to the database,
// ensuring that plain-text passwords are never stored in MongoDB.

const mongoose = require('mongoose'); // Import Mongoose ODM for MongoDB
const bcrypt = require('bcryptjs');   // Import bcrypt for password hashing

// Define the User schema — this determines how user documents look in MongoDB
const userSchema = new mongoose.Schema({
    // Full name of the user
    name: {
        type: String,
        required: [true, 'Please provide a name'], // Validation: name is required
        trim: true // Remove leading/trailing whitespace
    },

    // Email address — must be unique across all users
    email: {
        type: String,
        required: [true, 'Please provide an email'],
        unique: true, // MongoDB will create a unique index on this field
        lowercase: true, // Convert to lowercase before saving
        trim: true,
        match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'] // Regex validation
    },

    // Hashed password — never store plain text passwords!
    password: {
        type: String,
        required: [true, 'Please provide a password'],
        minlength: [6, 'Password must be at least 6 characters'],
        select: false // Don't include password in queries by default (security)
    },

    // Role determines access level: 'member' or 'admin'
    role: {
        type: String,
        enum: ['member', 'admin'], // Only these two values are allowed
        default: 'member' // New users are members by default
    },

    // Phone number (optional)
    phone: {
        type: String,
        trim: true
    },

    // Profile avatar URL (optional)
    avatar: {
        type: String,
        default: '' // Empty string means no avatar
    },

    // Date when the user account was created
    joinDate: {
        type: Date,
        default: Date.now // Automatically set to current date/time
    }
}, {
    timestamps: true // Adds createdAt and updatedAt fields automatically
});

// ============================================
// PRE-SAVE HOOK — Hash password before saving
// ============================================
// This is a Mongoose middleware that runs BEFORE every save() operation.
// It checks if the password field was modified, and if so, hashes it.
userSchema.pre('save', async function(next) {
    // Only hash the password if it was modified (or is new)
    if (!this.isModified('password')) {
        return next(); // Skip hashing if password hasn't changed
    }

    // Generate a salt (random data to make the hash unique)
    const salt = await bcrypt.genSalt(10); // 10 rounds of salting

    // Hash the password with the generated salt
    this.password = await bcrypt.hash(this.password, salt);

    next(); // Continue with the save operation
});

// ============================================
// INSTANCE METHOD — Compare entered password with hashed password
// ============================================
// This method is available on every User document instance.
// It's used during login to verify if the entered password matches.
userSchema.methods.matchPassword = async function(enteredPassword) {
    // bcrypt.compare() hashes the entered password and compares it
    return await bcrypt.compare(enteredPassword, this.password);
};

// Create and export the User model
// MongoDB will create a 'users' collection automatically
module.exports = mongoose.model('User', userSchema);
