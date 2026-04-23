// ============================================
// routes/payments.js — Payment Management Routes
// ============================================
// These routes handle payment recording, history, and revenue tracking.
// Demonstrates: CRUD operations, date range queries, MongoDB aggregation

const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');
const Member = require('../models/Member');
const { protect, adminOnly } = require('../middleware/auth');

// ============================================
// GET /api/payments — Get All Payments (with filters)
// ============================================
// Retrieves payments with optional filters for date, status, and method.
// Demonstrates: MongoDB comparison operators ($gte, $lte), populate()
router.get('/', protect, adminOnly, async (req, res) => {
    try {
        const { memberId, status, method, startDate, endDate } = req.query;

        // Build dynamic query with MongoDB operators
        let query = {};

        if (memberId) query.memberId = memberId;
        if (status && status !== 'all') query.status = status;
        if (method && method !== 'all') query.method = method;

        // Date range filter using MongoDB comparison operators
        // $gte = greater than or equal, $lte = less than or equal
        if (startDate || endDate) {
            query.paymentDate = {};
            if (startDate) query.paymentDate.$gte = new Date(startDate); // From this date
            if (endDate) query.paymentDate.$lte = new Date(endDate);     // Up to this date
        }

        // READ operation — Find all payments matching filters
        const payments = await Payment.find(query)
            .populate({
                path: 'memberId',
                populate: {
                    path: 'userId',
                    select: 'name email' // Only get name and email from User
                }
            })
            .populate('planId', 'name price tier')
            .sort({ paymentDate: -1 }); // Newest payments first

        res.json({
            success: true,
            count: payments.length,
            data: payments
        });
    } catch (error) {
        console.error('Get payments error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch payments.',
            error: error.message
        });
    }
});

// ============================================
// GET /api/payments/:id — Get Single Payment
// ============================================
router.get('/:id', protect, adminOnly, async (req, res) => {
    try {
        const payment = await Payment.findById(req.params.id)
            .populate({
                path: 'memberId',
                populate: { path: 'userId', select: 'name email' }
            })
            .populate('planId', 'name price tier');

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found.'
            });
        }

        res.json({
            success: true,
            data: payment
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to fetch payment.',
            error: error.message
        });
    }
});

// ============================================
// POST /api/payments — Record a New Payment
// ============================================
// Creates a new payment record and optionally updates member's plan.
// Demonstrates: Document creation with references, conditional updates
router.post('/', protect, adminOnly, async (req, res) => {
    try {
        const { memberId, amount, planId, method, status, transactionId, notes } = req.body;

        // Verify the member exists
        const member = await Member.findById(memberId);
        if (!member) {
            return res.status(404).json({
                success: false,
                message: 'Member not found.'
            });
        }

        // CREATE operation — Insert new Payment document
        const payment = await Payment.create({
            memberId,
            amount,
            planId: planId || null,
            method: method || 'cash',
            status: status || 'completed',
            transactionId: transactionId || '',
            notes: notes || ''
        });

        // If a plan was paid for, update the member's plan and end date
        if (planId && status !== 'failed') {
            const Plan = require('../models/Plan');
            const plan = await Plan.findById(planId);
            if (plan) {
                const newEndDate = new Date();
                newEndDate.setMonth(newEndDate.getMonth() + plan.duration);

                // UPDATE the member's plan and extend their membership
                await Member.findByIdAndUpdate(memberId, {
                    planId: planId,
                    endDate: newEndDate,
                    status: 'active'
                });
            }
        }

        // Populate references before sending response
        const populatedPayment = await Payment.findById(payment._id)
            .populate({
                path: 'memberId',
                populate: { path: 'userId', select: 'name email' }
            })
            .populate('planId', 'name price tier');

        res.status(201).json({
            success: true,
            message: 'Payment recorded successfully!',
            data: populatedPayment
        });
    } catch (error) {
        console.error('Create payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to record payment.',
            error: error.message
        });
    }
});

// ============================================
// PUT /api/payments/:id — Update a Payment
// ============================================
router.put('/:id', protect, adminOnly, async (req, res) => {
    try {
        const payment = await Payment.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        )
            .populate({
                path: 'memberId',
                populate: { path: 'userId', select: 'name email' }
            })
            .populate('planId', 'name price tier');

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found.'
            });
        }

        res.json({
            success: true,
            message: 'Payment updated successfully!',
            data: payment
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to update payment.',
            error: error.message
        });
    }
});

// ============================================
// DELETE /api/payments/:id — Delete a Payment
// ============================================
router.delete('/:id', protect, adminOnly, async (req, res) => {
    try {
        const payment = await Payment.findById(req.params.id);
        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found.'
            });
        }

        await Payment.deleteOne({ _id: req.params.id });

        res.json({
            success: true,
            message: 'Payment deleted successfully.'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to delete payment.',
            error: error.message
        });
    }
});

module.exports = router;
