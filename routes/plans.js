// ============================================
// routes/plans.js — Subscription Plan Routes
// ============================================
// These routes manage gym subscription plans (Basic, Standard, Premium, VIP).
// Public users can view plans; only admins can create, update, or delete them.
// Demonstrates: Full CRUD, role-based access control

const express = require('express');
const router = express.Router();
const Plan = require('../models/Plan');
const { protect, adminOnly } = require('../middleware/auth');

// ============================================
// GET /api/plans — Get All Plans (Public)
// ============================================
// Anyone can view available plans — no authentication required.
// Demonstrates: find() with query filters, sort()
router.get('/', async (req, res) => {
    try {
        const { tier, active } = req.query;

        // Build query object
        let query = {};
        if (tier) query.tier = tier;
        if (active !== undefined) query.isActive = active === 'true';

        // READ operation — Fetch all plans, sorted by price (ascending)
        const plans = await Plan.find(query).sort({ price: 1 });

        res.json({
            success: true,
            count: plans.length,
            data: plans
        });
    } catch (error) {
        console.error('Get plans error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch plans.',
            error: error.message
        });
    }
});

// ============================================
// GET /api/plans/:id — Get Single Plan
// ============================================
router.get('/:id', async (req, res) => {
    try {
        const plan = await Plan.findById(req.params.id);

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Plan not found.'
            });
        }

        res.json({
            success: true,
            data: plan
        });
    } catch (error) {
        console.error('Get plan error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch plan.',
            error: error.message
        });
    }
});

// ============================================
// POST /api/plans — Create a New Plan (Admin Only)
// ============================================
// Demonstrates: Document creation with validation
router.post('/', protect, adminOnly, async (req, res) => {
    try {
        const { name, price, duration, features, tier, maxMembers, description } = req.body;

        // CREATE operation — Insert new Plan document
        const plan = await Plan.create({
            name,
            price,
            duration,
            features: features || [],
            tier,
            maxMembers: maxMembers || 0,
            description: description || ''
        });

        res.status(201).json({
            success: true,
            message: 'Plan created successfully!',
            data: plan
        });
    } catch (error) {
        console.error('Create plan error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create plan.',
            error: error.message
        });
    }
});

// ============================================
// PUT /api/plans/:id — Update a Plan (Admin Only)
// ============================================
// Demonstrates: findByIdAndUpdate() with validators
router.put('/:id', protect, adminOnly, async (req, res) => {
    try {
        const { name, price, duration, features, tier, isActive, maxMembers, description } = req.body;

        // UPDATE operation — Find and update the plan
        const plan = await Plan.findByIdAndUpdate(
            req.params.id,
            { name, price, duration, features, tier, isActive, maxMembers, description },
            { new: true, runValidators: true }
        );

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Plan not found.'
            });
        }

        res.json({
            success: true,
            message: 'Plan updated successfully!',
            data: plan
        });
    } catch (error) {
        console.error('Update plan error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update plan.',
            error: error.message
        });
    }
});

// ============================================
// DELETE /api/plans/:id — Delete a Plan (Admin Only)
// ============================================
// Demonstrates: deleteOne() — removes a document from the collection
router.delete('/:id', protect, adminOnly, async (req, res) => {
    try {
        const plan = await Plan.findById(req.params.id);

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: 'Plan not found.'
            });
        }

        // DELETE operation — Remove the plan from MongoDB
        await Plan.deleteOne({ _id: req.params.id });

        res.json({
            success: true,
            message: 'Plan deleted successfully.'
        });
    } catch (error) {
        console.error('Delete plan error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete plan.',
            error: error.message
        });
    }
});

module.exports = router;
