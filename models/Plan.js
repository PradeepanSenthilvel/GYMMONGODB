// ============================================
// models/Plan.js — Subscription Plan Schema for MongoDB
// ============================================
// This model stores different gym subscription plans (Basic, Standard, Premium, VIP).
// Each plan has different prices, durations, and features.
// Demonstrates MongoDB's ability to store arrays and use enum validation.

const mongoose = require('mongoose'); // Import Mongoose ODM

// Define the Plan schema
const planSchema = new mongoose.Schema({
    // Plan name (e.g., "Basic", "Premium", "VIP")
    name: {
        type: String,
        required: [true, 'Plan name is required'],
        trim: true,
        unique: true // Each plan must have a unique name
    },

    // Monthly price in currency (e.g., ₹499, ₹999)
    price: {
        type: Number,
        required: [true, 'Plan price is required'],
        min: [0, 'Price cannot be negative'] // Validation: no negative prices
    },

    // Duration of the plan in months
    duration: {
        type: Number,
        required: [true, 'Plan duration is required'],
        min: [1, 'Duration must be at least 1 month']
    },

    // List of features included in this plan (array of strings)
    // MongoDB natively supports arrays — no need for separate tables!
    features: [{
        type: String,
        trim: true
    }],

    // Plan tier — determines the level/category of the plan
    tier: {
        type: String,
        enum: ['basic', 'standard', 'premium', 'vip'], // Only these values allowed
        required: true
    },

    // Whether this plan is currently available for purchase
    isActive: {
        type: Boolean,
        default: true // Plans are active by default
    },

    // Maximum number of members allowed on this plan (0 = unlimited)
    maxMembers: {
        type: Number,
        default: 0 // 0 means no limit
    },

    // Description of the plan
    description: {
        type: String,
        default: ''
    }
}, {
    timestamps: true // Auto-add createdAt and updatedAt
});

// Create and export the Plan model
// MongoDB will create a 'plans' collection
module.exports = mongoose.model('Plan', planSchema);
