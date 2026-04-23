// ============================================
// middleware/auth.js — Authentication Middleware
// ============================================
// This middleware protects API routes by verifying JWT tokens.
// It ensures only authenticated users can access protected routes,
// and only admin users can access admin-only routes.

const jwt = require('jsonwebtoken');  // For verifying JWT tokens
const User = require('../models/User'); // User model to find user by ID

// ============================================
// PROTECT MIDDLEWARE — Verify JWT Token
// ============================================
// This middleware checks if the request has a valid JWT token.
// If valid, it attaches the user object to req.user for use in route handlers.
const protect = async (req, res, next) => {
    let token;

    // Check if the Authorization header exists and starts with 'Bearer'
    // Format: "Bearer <token>"
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            // Extract the token from the header (remove 'Bearer ' prefix)
            token = req.headers.authorization.split(' ')[1];

            // Verify the token using the secret key
            // jwt.verify() will throw an error if the token is invalid or expired
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Find the user by the ID stored in the token
            // .select('-password') excludes the password field from the result
            req.user = await User.findById(decoded.id).select('-password');

            // If user not found (e.g., account was deleted after token was issued)
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'User not found. Please login again.'
                });
            }

            next(); // User is authenticated, proceed to the next middleware/route
        } catch (error) {
            // Token is invalid or expired
            console.error('Auth middleware error:', error.message);
            return res.status(401).json({
                success: false,
                message: 'Not authorized. Invalid or expired token.'
            });
        }
    }

    // No token provided at all
    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Not authorized. No token provided.'
        });
    }
};

// ============================================
// ADMIN ONLY MIDDLEWARE — Check if user is an admin
// ============================================
// This middleware must be used AFTER the 'protect' middleware.
// It checks if the authenticated user has the 'admin' role.
const adminOnly = (req, res, next) => {
    // req.user is set by the 'protect' middleware
    if (req.user && req.user.role === 'admin') {
        next(); // User is admin, proceed
    } else {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Admin privileges required.'
        });
    }
};

// Export both middleware functions
module.exports = { protect, adminOnly };
