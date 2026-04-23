// ============================================
// routes/members.js — Member Management Routes (Admin CRUD)
// ============================================
// These routes provide full CRUD operations for managing gym members.
// Only admin users can access these routes.
// Demonstrates: MongoDB CRUD, populate(), query filters, search

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Member = require('../models/Member');
const { protect, adminOnly } = require('../middleware/auth');

// ============================================
// GET /api/members — Get All Members (with filters)
// ============================================
// Retrieves all members with optional search and filter capabilities.
// Demonstrates: MongoDB query operators, populate(), chaining queries
router.get('/', protect, adminOnly, async (req, res) => {
    try {
        const { search, status, plan } = req.query;

        // Build a dynamic query object for MongoDB
        let query = {};

        // Filter by membership status if provided
        if (status && status !== 'all') {
            query.status = status; // e.g., { status: 'active' }
        }

        // Filter by plan if provided
        if (plan && plan !== 'all') {
            query.planId = plan; // Filter by plan ObjectId
        }

        // READ operation — Find all members matching the query
        // populate() replaces ObjectId references with actual document data
        let members = await Member.find(query)
            .populate('userId', 'name email phone joinDate role') // Get user details (selected fields only)
            .populate('planId', 'name price tier duration')       // Get plan details
            .sort({ createdAt: -1 }); // Sort by newest first

        // If search term is provided, filter results by user name or email
        // This is done in-memory after populate (since we search on populated fields)
        if (search) {
            const searchRegex = new RegExp(search, 'i'); // Case-insensitive regex
            members = members.filter(m =>
                m.userId && (
                    searchRegex.test(m.userId.name) ||
                    searchRegex.test(m.userId.email)
                )
            );
        }

        res.json({
            success: true,
            count: members.length,
            data: members
        });
    } catch (error) {
        console.error('Get members error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch members.',
            error: error.message
        });
    }
});

// ============================================
// GET /api/members/:id — Get Single Member by ID
// ============================================
// Retrieves a specific member by their MongoDB _id.
// Demonstrates: findById() with populate()
router.get('/:id', protect, adminOnly, async (req, res) => {
    try {
        // READ operation — Find one member by _id
        const member = await Member.findById(req.params.id)
            .populate('userId', 'name email phone joinDate role')
            .populate('planId');

        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found.'
            });
        }

        res.json({
            success: true,
            data: member
        });
    } catch (error) {
        console.error('Get member error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch member.',
            error: error.message
        });
    }
});

// ============================================
// POST /api/members — Create a New Member (Admin)
// ============================================
// Admin creates a new user account and member profile.
// Demonstrates: Multiple document creation, transaction-like logic
router.post('/', protect, adminOnly, async (req, res) => {
    try {
        const { name, email, password, phone, planId, status, healthInfo, goals } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'A user with this email already exists.'
            });
        }

        // CREATE operation — Create the User document first
        const user = await User.create({
            name,
            email,
            password: password || 'member123', // Default password if not provided
            phone: phone || ''
        });

        // Calculate the membership end date based on the plan duration
        let endDate = null;
        if (planId) {
            const Plan = require('../models/Plan');
            const plan = await Plan.findById(planId);
            if (plan) {
                endDate = new Date();
                endDate.setMonth(endDate.getMonth() + plan.duration); // Add plan duration in months
            }
        }

        // CREATE operation — Create the Member profile linked to the user
        const member = await Member.create({
            userId: user._id,
            planId: planId || null,
            status: status || 'active',
            endDate,
            healthInfo: healthInfo || {},
            goals: goals || []
        });

        // Populate the references before sending response
        const populatedMember = await Member.findById(member._id)
            .populate('userId', 'name email phone joinDate role')
            .populate('planId', 'name price tier duration');

        res.status(201).json({
            success: true,
            message: 'Member created successfully!',
            data: populatedMember
        });
    } catch (error) {
        console.error('Create member error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create member.',
            error: error.message
        });
    }
});

// ============================================
// PUT /api/members/:id — Update a Member
// ============================================
// Updates member profile and optionally the linked user account.
// Demonstrates: findByIdAndUpdate(), conditional updates
router.put('/:id', protect, adminOnly, async (req, res) => {
    try {
        const { name, phone, planId, status, endDate, healthInfo, goals } = req.body;

        // Find the member first to get the userId
        const member = await Member.findById(req.params.id);
        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found.'
            });
        }

        // UPDATE operation — Update User document (name, phone)
        if (name || phone) {
            await User.findByIdAndUpdate(member.userId, {
                ...(name && { name }),     // Only update name if provided
                ...(phone && { phone })    // Only update phone if provided
            });
        }

        // Build update object for Member
        const memberUpdate = {};
        if (planId !== undefined) memberUpdate.planId = planId;
        if (status) memberUpdate.status = status;
        if (endDate) memberUpdate.endDate = endDate;
        if (healthInfo) memberUpdate.healthInfo = healthInfo;
        if (goals) memberUpdate.goals = goals;

        // If plan is being changed, recalculate end date
        if (planId) {
            const Plan = require('../models/Plan');
            const plan = await Plan.findById(planId);
            if (plan) {
                const newEndDate = new Date();
                newEndDate.setMonth(newEndDate.getMonth() + plan.duration);
                memberUpdate.endDate = newEndDate;
            }
        }

        // UPDATE operation — Update the Member document
        const updatedMember = await Member.findByIdAndUpdate(
            req.params.id,
            memberUpdate,
            { new: true, runValidators: true } // Return updated doc, run validators
        )
            .populate('userId', 'name email phone joinDate role')
            .populate('planId', 'name price tier duration');

        res.json({
            success: true,
            message: 'Member updated successfully!',
            data: updatedMember
        });
    } catch (error) {
        console.error('Update member error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update member.',
            error: error.message
        });
    }
});

// ============================================
// DELETE /api/members/:id — Delete a Member
// ============================================
// Removes a member profile and their user account.
// Demonstrates: deleteOne(), cascading deletes across collections
router.delete('/:id', protect, adminOnly, async (req, res) => {
    try {
        // Find the member to be deleted
        const member = await Member.findById(req.params.id);
        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found.'
            });
        }

        // DELETE operation — Remove the Member document
        await Member.deleteOne({ _id: req.params.id });

        // DELETE operation — Also remove the associated User document
        // This is a cascading delete — when a member is removed, their account goes too
        await User.deleteOne({ _id: member.userId });

        // Also clean up related records
        const Payment = require('../models/Payment');
        const Attendance = require('../models/Attendance');
        await Payment.deleteMany({ memberId: req.params.id });    // Delete all payments
        await Attendance.deleteMany({ memberId: req.params.id }); // Delete attendance records

        res.json({
            success: true,
            message: 'Member and all related records deleted successfully.'
        });
    } catch (error) {
        console.error('Delete member error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete member.',
            error: error.message
        });
    }
});

// Export the router
module.exports = router;
