// ============================================
// models/Attendance.js — Attendance Tracking Schema for MongoDB
// ============================================
// This model records gym check-in and check-out times for members.
// Demonstrates date handling and duration calculation in MongoDB documents.

const mongoose = require('mongoose'); // Import Mongoose ODM

// Define the Attendance schema
const attendanceSchema = new mongoose.Schema({
    // Reference to the Member who checked in
    memberId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Member', // References the 'Member' model
        required: [true, 'Member ID is required']
    },

    // Check-in timestamp
    checkIn: {
        type: Date,
        default: Date.now, // Automatically set when record is created
        required: true
    },

    // Check-out timestamp (null until member checks out)
    checkOut: {
        type: Date,
        default: null // Will be set when member checks out
    },

    // Duration of the gym session in minutes (calculated on check-out)
    duration: {
        type: Number,
        default: 0 // Will be calculated: checkOut - checkIn
    },

    // Optional notes (e.g., "Worked on cardio", "Personal training session")
    notes: {
        type: String,
        default: ''
    }
}, {
    timestamps: true // Auto-add createdAt and updatedAt
});

// ============================================
// INDEX — Speed up queries that filter by member and date
// ============================================
attendanceSchema.index({ memberId: 1, checkIn: -1 }); // Compound index

// ============================================
// PRE-SAVE HOOK — Calculate duration when checking out
// ============================================
// When checkOut is set, automatically calculate the session duration in minutes
attendanceSchema.pre('save', function(next) {
    if (this.checkOut && this.checkIn) {
        // Calculate duration in minutes
        const diffMs = this.checkOut - this.checkIn; // Difference in milliseconds
        this.duration = Math.round(diffMs / (1000 * 60)); // Convert to minutes
    }
    next();
});

// Create and export the Attendance model
// MongoDB will create an 'attendances' collection
module.exports = mongoose.model('Attendance', attendanceSchema);
