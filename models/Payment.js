// ============================================
// models/Payment.js — Payment Record Schema for MongoDB
// ============================================
// This model tracks all payment transactions for gym memberships.
// It references both the Member and Plan models to link payments to specific
// members and their subscription plans.

const mongoose = require('mongoose'); // Import Mongoose ODM

// Define the Payment schema
const paymentSchema = new mongoose.Schema({
    // Reference to the Member who made the payment
    memberId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Member', // References the 'Member' model
        required: [true, 'Member ID is required']
    },

    // Payment amount in currency
    amount: {
        type: Number,
        required: [true, 'Payment amount is required'],
        min: [0, 'Amount cannot be negative']
    },

    // Reference to the Plan this payment is for
    planId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Plan', // References the 'Plan' model
        default: null
    },

    // Date when the payment was made
    paymentDate: {
        type: Date,
        default: Date.now // Automatically set to current date
    },

    // Payment method used
    method: {
        type: String,
        enum: ['cash', 'card', 'upi', 'online', 'bank_transfer'], // Allowed methods
        default: 'cash'
    },

    // Payment status
    status: {
        type: String,
        enum: ['completed', 'pending', 'failed', 'refunded'], // Allowed statuses
        default: 'completed'
    },

    // Unique transaction ID (for digital payments)
    transactionId: {
        type: String,
        default: '' // Empty for cash payments
    },

    // Additional notes about the payment
    notes: {
        type: String,
        default: ''
    }
}, {
    timestamps: true // Auto-add createdAt and updatedAt
});

// ============================================
// INDEX — Create index on memberId for faster queries
// ============================================
// Indexes speed up query performance when searching by memberId
paymentSchema.index({ memberId: 1 }); // 1 = ascending order index
paymentSchema.index({ paymentDate: -1 }); // -1 = descending (newest first)

// Create and export the Payment model
// MongoDB will create a 'payments' collection
module.exports = mongoose.model('Payment', paymentSchema);
