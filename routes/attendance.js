// ============================================
// routes/attendance.js — Attendance Tracking Routes
// ============================================
// These routes handle gym check-in/check-out and attendance history.
// Demonstrates: Date queries, pre-save hooks, duration calculation

const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Member = require('../models/Member');
const { protect, adminOnly } = require('../middleware/auth');

// ============================================
// POST /api/attendance/check-in — Record Check-In
// ============================================
// Creates a new attendance record when a member checks into the gym.
// Demonstrates: Document creation, date handling
router.post('/check-in', protect, async (req, res) => {
    try {
        let { memberId } = req.body;

        // If not admin, use the logged-in user's member profile
        if (req.user.role !== 'admin') {
            const member = await Member.findOne({ userId: req.user._id });
            if (!member) {
                return res.status(404).json({
                    success: false,
                    message: 'Member profile not found.'
                });
            }
            memberId = member._id;
        }

        // Check if member already has an active check-in (no check-out yet)
        const activeSession = await Attendance.findOne({
            memberId,
            checkOut: null // null checkOut means they haven't checked out yet
        });

        if (activeSession) {
            return res.status(400).json({
                success: false,
                message: 'You already have an active gym session. Please check out first.'
            });
        }

        // CREATE operation — Record the check-in
        const attendance = await Attendance.create({
            memberId,
            checkIn: new Date() // Current timestamp
        });

        // Populate member details
        const populated = await Attendance.findById(attendance._id)
            .populate({
                path: 'memberId',
                populate: { path: 'userId', select: 'name email' }
            });

        res.status(201).json({
            success: true,
            message: 'Checked in successfully! Enjoy your workout! 💪',
            data: populated
        });
    } catch (error) {
        console.error('Check-in error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to check in.',
            error: error.message
        });
    }
});

// ============================================
// PUT /api/attendance/check-out/:id — Record Check-Out
// ============================================
// Updates an attendance record with the check-out time.
// The pre-save hook in the model automatically calculates duration.
router.put('/check-out/:id', protect, async (req, res) => {
    try {
        // Find the attendance record
        const attendance = await Attendance.findById(req.params.id);

        if (!attendance) {
            return res.status(404).json({
                success: false,
                message: 'Attendance record not found.'
            });
        }

        if (attendance.checkOut) {
            return res.status(400).json({
                success: false,
                message: 'Already checked out for this session.'
            });
        }

        // UPDATE operation — Set check-out time
        // The pre-save hook will calculate duration automatically
        attendance.checkOut = new Date();
        await attendance.save(); // Triggers the pre-save hook

        const populated = await Attendance.findById(attendance._id)
            .populate({
                path: 'memberId',
                populate: { path: 'userId', select: 'name email' }
            });

        res.json({
            success: true,
            message: `Checked out! Session duration: ${attendance.duration} minutes. Great workout! 🎉`,
            data: populated
        });
    } catch (error) {
        console.error('Check-out error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to check out.',
            error: error.message
        });
    }
});

// ============================================
// GET /api/attendance/member/:memberId — Get Member's Attendance History
// ============================================
// Retrieves all attendance records for a specific member.
// Demonstrates: Query with sort and date filtering
router.get('/member/:memberId', protect, async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        let query = { memberId: req.params.memberId };

        // Optional date range filter
        if (startDate || endDate) {
            query.checkIn = {};
            if (startDate) query.checkIn.$gte = new Date(startDate);
            if (endDate) query.checkIn.$lte = new Date(endDate);
        }

        // READ operation — Find all attendance for this member
        const attendance = await Attendance.find(query)
            .populate({
                path: 'memberId',
                populate: { path: 'userId', select: 'name email' }
            })
            .sort({ checkIn: -1 }); // Newest first

        res.json({
            success: true,
            count: attendance.length,
            data: attendance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch attendance history.',
            error: error.message
        });
    }
});

// ============================================
// GET /api/attendance/today — Get Today's Attendance
// ============================================
// Retrieves all check-ins for today.
// Demonstrates: Date range query for "today"
router.get('/today', protect, adminOnly, async (req, res) => {
    try {
        // Create date range for today (midnight to midnight)
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Start of today

        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1); // Start of tomorrow

        // READ operation — Find all attendance where checkIn is today
        // Uses MongoDB's $gte (>=) and $lt (<) operators
        const attendance = await Attendance.find({
            checkIn: {
                $gte: today,    // Greater than or equal to start of today
                $lt: tomorrow   // Less than start of tomorrow
            }
        })
            .populate({
                path: 'memberId',
                populate: { path: 'userId', select: 'name email' }
            })
            .sort({ checkIn: -1 });

        res.json({
            success: true,
            count: attendance.length,
            data: attendance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch today\'s attendance.',
            error: error.message
        });
    }
});

// ============================================
// GET /api/attendance/my — Get Current User's Attendance
// ============================================
router.get('/my', protect, async (req, res) => {
    try {
        const member = await Member.findOne({ userId: req.user._id });
        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member profile not found.'
            });
        }

        const attendance = await Attendance.find({ memberId: member._id })
            .sort({ checkIn: -1 })
            .limit(30); // Last 30 records

        // Check for active session
        const activeSession = await Attendance.findOne({
            memberId: member._id,
            checkOut: null
        });

        res.json({
            success: true,
            count: attendance.length,
            activeSession: activeSession || null,
            data: attendance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch your attendance.',
            error: error.message
        });
    }
});

// ============================================
// DELETE /api/attendance/:id — Delete Attendance Record
// ============================================
router.delete('/:id', protect, adminOnly, async (req, res) => {
    try {
        const attendance = await Attendance.findById(req.params.id);
        if (!attendance) {
            return res.status(404).json({
                success: false,
                message: 'Attendance record not found.'
            });
        }

        await Attendance.deleteOne({ _id: req.params.id });

        res.json({
            success: true,
            message: 'Attendance record deleted.'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to delete attendance record.',
            error: error.message
        });
    }
});

module.exports = router;
