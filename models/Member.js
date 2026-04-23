// ============================================
// models/Member.js — Member Profile Schema for MongoDB
// ============================================
// This model stores detailed gym membership information.
// It references the User model (for account info) and Plan model (for subscription).
// This demonstrates MongoDB's document references (similar to foreign keys in SQL).

const mongoose = require('mongoose'); // Import Mongoose ODM

// Define the Member schema
const memberSchema = new mongoose.Schema({
    // Reference to the User document — links member profile to user account
    // This is how MongoDB handles relationships between collections
    userId: {
        type: mongoose.Schema.Types.ObjectId, // MongoDB ObjectId type
        ref: 'User', // References the 'User' model
        required: true // Every member must have a user account
    },

    // Reference to the Plan document — which subscription plan the member has
    planId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Plan', // References the 'Plan' model
        default: null // Can be null if no plan is assigned yet
    },

    // When the membership starts
    startDate: {
        type: Date,
        default: Date.now
    },

    // When the membership expires
    endDate: {
        type: Date,
        default: null // Null means no active plan
    },

    // Current membership status
    status: {
        type: String,
        enum: ['active', 'expired', 'frozen', 'cancelled'], // Allowed status values
        default: 'active'
    },

    // Emergency contact information (embedded document)
    emergencyContact: {
        name: { type: String, default: '' },
        phone: { type: String, default: '' },
        relation: { type: String, default: '' }
    },

    // Health information (embedded document — shows MongoDB's nested document feature)
    healthInfo: {
        height: { type: Number, default: 0 },  // in cm
        weight: { type: Number, default: 0 },  // in kg
        bloodGroup: { type: String, default: '' },
        conditions: { type: String, default: '' } // Any medical conditions
    },

    // Fitness goals (array of strings — MongoDB can store arrays natively!)
    goals: [{
        type: String,
        trim: true
    }]
}, {
    timestamps: true, // Adds createdAt and updatedAt
    toJSON: { virtuals: true },  // Include virtual fields in JSON output
    toObject: { virtuals: true } // Include virtual fields in Object output
});

// ============================================
// VIRTUAL FIELD — Calculate days remaining in membership
// ============================================
// Virtuals are computed properties that don't get stored in MongoDB.
// They're calculated on-the-fly when you access them.
memberSchema.virtual('daysRemaining').get(function() {
    if (!this.endDate) return 0; // No end date means no active plan

    const now = new Date();
    const end = new Date(this.endDate);
    const diffTime = end - now; // Difference in milliseconds
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); // Convert to days

    return diffDays > 0 ? diffDays : 0; // Return 0 if expired
});

// Create and export the Member model
// MongoDB will create a 'members' collection
module.exports = mongoose.model('Member', memberSchema);
