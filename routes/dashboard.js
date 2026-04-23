// ============================================
// routes/dashboard.js — Dashboard Analytics Routes
// ============================================
// These routes provide aggregated statistics for the admin dashboard.
// This is where MongoDB's Aggregation Pipeline really shines!
// Demonstrates: $match, $group, $sort, $lookup, $count, $sum

const express = require('express');
const router = express.Router();
const Member = require('../models/Member');
const Payment = require('../models/Payment');
const Plan = require('../models/Plan');
const Attendance = require('../models/Attendance');
const { protect, adminOnly } = require('../middleware/auth');

// ============================================
// GET /api/dashboard/stats — Get Dashboard Statistics
// ============================================
// Aggregates total members, revenue, active plans, and today's attendance.
// Demonstrates: countDocuments(), aggregate() with $sum
router.get('/stats', protect, adminOnly, async (req, res) => {
    try {
        // Count total members in the database
        const totalMembers = await Member.countDocuments();

        // Count active members only
        const activeMembers = await Member.countDocuments({ status: 'active' });

        // Count expired members
        const expiredMembers = await Member.countDocuments({ status: 'expired' });

        // Count frozen members
        const frozenMembers = await Member.countDocuments({ status: 'frozen' });

        // Count total plans
        const totalPlans = await Plan.countDocuments({ isActive: true });

        // ============================================
        // AGGREGATION PIPELINE — Calculate total revenue
        // ============================================
        // MongoDB aggregation is like SQL GROUP BY + SUM
        // $match filters documents, $group groups and calculates
        const revenueResult = await Payment.aggregate([
            {
                $match: { status: 'completed' } // Only count completed payments
            },
            {
                $group: {
                    _id: null, // Group ALL documents together (no grouping field)
                    totalRevenue: { $sum: '$amount' } // Sum up all amounts
                }
            }
        ]);

        const totalRevenue = revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

        // Count today's attendance
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const todayAttendance = await Attendance.countDocuments({
            checkIn: { $gte: today, $lt: tomorrow }
        });

        // Count pending payments
        const pendingPayments = await Payment.countDocuments({ status: 'pending' });

        res.json({
            success: true,
            data: {
                totalMembers,
                activeMembers,
                expiredMembers,
                frozenMembers,
                totalPlans,
                totalRevenue,
                todayAttendance,
                pendingPayments
            }
        });
    } catch (error) {
        console.error('Dashboard stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard stats.',
            error: error.message
        });
    }
});

// ============================================
// GET /api/dashboard/recent-members — Get Recently Joined Members
// ============================================
// Fetches the 5 most recently created members.
// Demonstrates: find() with limit() and sort()
router.get('/recent-members', protect, adminOnly, async (req, res) => {
    try {
        const recentMembers = await Member.find()
            .populate('userId', 'name email phone joinDate')
            .populate('planId', 'name tier')
            .sort({ createdAt: -1 }) // Newest first
            .limit(5);              // Only get 5 records

        res.json({
            success: true,
            data: recentMembers
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch recent members.',
            error: error.message
        });
    }
});

// ============================================
// GET /api/dashboard/revenue-chart — Monthly Revenue Data
// ============================================
// Groups payments by month to create chart data.
// Demonstrates: Advanced MongoDB Aggregation Pipeline with $group,
// $dateToString, $sort — perfect for explaining to faculty!
router.get('/revenue-chart', protect, adminOnly, async (req, res) => {
    try {
        // ============================================
        // AGGREGATION PIPELINE — Group revenue by month
        // ============================================
        // This pipeline:
        // 1. Filters only completed payments ($match)
        // 2. Groups by year-month and sums the amounts ($group)
        // 3. Sorts by date ascending ($sort)
        // 4. Limits to last 12 months ($limit)
        const monthlyRevenue = await Payment.aggregate([
            // Stage 1: Filter — only include completed payments
            {
                $match: { status: 'completed' }
            },
            // Stage 2: Group — group by year-month, sum amounts
            {
                $group: {
                    // _id defines the grouping key
                    // $dateToString formats the date as "YYYY-MM"
                    _id: {
                        $dateToString: {
                            format: '%Y-%m',  // e.g., "2024-10"
                            date: '$paymentDate'
                        }
                    },
                    // Calculate total revenue for each month
                    totalAmount: { $sum: '$amount' },
                    // Count number of payments in each month
                    count: { $sum: 1 }
                }
            },
            // Stage 3: Sort by month (ascending)
            {
                $sort: { _id: 1 }
            },
            // Stage 4: Limit to last 12 months
            {
                $limit: 12
            }
        ]);

        res.json({
            success: true,
            data: monthlyRevenue
        });
    } catch (error) {
        console.error('Revenue chart error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch revenue data.',
            error: error.message
        });
    }
});

// ============================================
// GET /api/dashboard/plan-distribution — Members per Plan
// ============================================
// Shows how many members are on each plan.
// Demonstrates: Aggregation with $lookup (like SQL JOIN)
router.get('/plan-distribution', protect, adminOnly, async (req, res) => {
    try {
        const distribution = await Member.aggregate([
            // Stage 1: Group members by planId and count them
            {
                $group: {
                    _id: '$planId',
                    count: { $sum: 1 }
                }
            },
            // Stage 2: Lookup (JOIN) — get plan details from plans collection
            {
                $lookup: {
                    from: 'plans',        // The collection to join with
                    localField: '_id',    // Field from the current collection
                    foreignField: '_id',  // Field from the 'plans' collection
                    as: 'plan'           // Name for the joined data
                }
            },
            // Stage 3: Unwind — convert plan array to single object
            {
                $unwind: {
                    path: '$plan',
                    preserveNullAndEmptyArrays: true // Keep members without plans
                }
            },
            // Stage 4: Sort by count (most popular plans first)
            {
                $sort: { count: -1 }
            }
        ]);

        res.json({
            success: true,
            data: distribution
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch plan distribution.',
            error: error.message
        });
    }
});

module.exports = router;
