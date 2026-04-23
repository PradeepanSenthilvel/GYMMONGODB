// ============================================
// app.js — Landing Page Interactions
// ============================================
// Handles: navbar scroll effect, mobile menu toggle,
// stats counter animation, smooth scrolling, and pricing cards.

// ============================================
// API BASE URL — Change this if your server is on a different port
// ============================================
const API_BASE = ''; // Empty string = same origin (localhost:3000)

// ============================================
// TOAST NOTIFICATION SYSTEM
// ============================================
// Shows a temporary notification message at the top-right corner.
// Types: 'success', 'error', 'warning', 'info'
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    // Choose icon based on type
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };

    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${icons[type]}</span>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    // Remove toast after 4 seconds
    setTimeout(() => {
        toast.remove();
    }, 4000);
}

// ============================================
// AUTH HELPER — Check if user is logged in
// ============================================
// Reads the JWT token from localStorage
function getToken() {
    return localStorage.getItem('gym_token');
}

function getUser() {
    const user = localStorage.getItem('gym_user');
    return user ? JSON.parse(user) : null;
}

function isLoggedIn() {
    return !!getToken();
}

function isAdmin() {
    const user = getUser();
    return user && user.role === 'admin';
}

// Logout function — clears stored auth data
function logout() {
    localStorage.removeItem('gym_token');
    localStorage.removeItem('gym_user');
    showToast('Logged out successfully!', 'success');
    setTimeout(() => {
        window.location.href = '/';
    }, 500);
}

// ============================================
// API HELPER — Make authenticated API requests
// ============================================
// Adds JWT token to the request headers automatically.
async function apiRequest(url, options = {}) {
    const token = getToken();

    // Set default headers
    const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
    };

    try {
        const response = await fetch(`${API_BASE}${url}`, {
            ...options,
            headers
        });

        const data = await response.json();

        // If token is expired or invalid, redirect to login
        if (response.status === 401) {
            localStorage.removeItem('gym_token');
            localStorage.removeItem('gym_user');
            window.location.href = '/login.html';
            return null;
        }

        return data;
    } catch (error) {
        console.error('API Request Error:', error);
        showToast('Network error. Please try again.', 'error');
        return null;
    }
}

// ============================================
// NAVBAR — Scroll effect & mobile menu toggle
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    const navbar = document.getElementById('navbar');
    const mobileToggle = document.getElementById('mobileToggle');
    const navLinks = document.getElementById('navLinks');

    // Add 'scrolled' class to navbar when scrolled down
    if (navbar) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        });
    }

    // Mobile menu toggle
    if (mobileToggle && navLinks) {
        mobileToggle.addEventListener('click', () => {
            navLinks.classList.toggle('open');
            mobileToggle.textContent = navLinks.classList.contains('open') ? '✕' : '☰';
        });
    }

    // Update navbar based on login status
    updateNavbar();

    // Animate stats counter on the landing page
    animateCounters();

    // Load pricing plans on the landing page
    loadPricingPlans();
});

// ============================================
// UPDATE NAVBAR — Show different buttons for logged-in users
// ============================================
function updateNavbar() {
    const navActions = document.querySelector('.nav-actions');
    if (!navActions) return;

    if (isLoggedIn()) {
        const user = getUser();
        navActions.innerHTML = `
            <a href="${isAdmin() ? '/admin/index.html' : '/dashboard.html'}" class="btn btn-secondary btn-sm">
                ${isAdmin() ? '👨‍💼 Admin Panel' : '📊 Dashboard'}
            </a>
            <button onclick="logout()" class="btn btn-primary btn-sm">Logout</button>
        `;
    }
    // If not logged in, keep the default Login/Join buttons
}

// ============================================
// STATS COUNTER ANIMATION
// ============================================
// Animates numbers counting up from 0 to their target value.
// Uses data-count attribute on elements with class 'stat-number'.
function animateCounters() {
    const counters = document.querySelectorAll('.stat-number[data-count]');

    counters.forEach(counter => {
        const target = parseInt(counter.getAttribute('data-count'));
        const duration = 2000; // Animation duration in ms
        const increment = target / (duration / 16); // 60fps
        let current = 0;

        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                counter.textContent = target + '+';
                clearInterval(timer);
            } else {
                counter.textContent = Math.floor(current) + '+';
            }
        }, 16);
    });
}

// ============================================
// LOAD PRICING PLANS — Fetch plans from API
// ============================================
// Fetches subscription plans from the backend and renders them as pricing cards.
async function loadPricingPlans() {
    const pricingGrid = document.getElementById('pricingGrid');
    if (!pricingGrid) return;

    try {
        const response = await fetch(`${API_BASE}/api/plans`);
        const data = await response.json();

        if (data.success && data.data.length > 0) {
            // Build HTML for each plan card
            pricingGrid.innerHTML = data.data.map((plan, index) => {
                // Mark the "Premium" plan as popular
                const isPopular = plan.tier === 'premium';

                // Choose badge color based on tier
                const tierColors = {
                    basic: 'badge-basic',
                    standard: 'badge-standard',
                    premium: 'badge-premium',
                    vip: 'badge-vip'
                };

                return `
                    <div class="pricing-card ${isPopular ? 'popular' : ''} animate-fadeInUp" style="animation-delay: ${index * 0.1}s">
                        <span class="pricing-tier badge ${tierColors[plan.tier] || 'badge-primary'}">${plan.tier}</span>
                        <h3>${plan.name}</h3>
                        <div class="pricing-price">₹${plan.price.toLocaleString()} <span>/ ${plan.duration} mo</span></div>
                        <p class="pricing-duration">${plan.description || 'Great plan for your fitness needs'}</p>
                        <ul class="pricing-features">
                            ${plan.features.map(f => `<li>${f}</li>`).join('')}
                        </ul>
                        <a href="/register.html?plan=${plan._id}"
                           class="btn ${isPopular ? 'btn-primary' : 'btn-secondary'} w-full">
                            ${isPopular ? 'Get Started →' : 'Choose Plan'}
                        </a>
                    </div>
                `;
            }).join('');
        } else {
            // Show placeholder cards if API is not reachable
            pricingGrid.innerHTML = generateFallbackPlans();
        }
    } catch (error) {
        // API not available — show static placeholder plans
        console.log('API not available, showing static plans');
        pricingGrid.innerHTML = generateFallbackPlans();
    }
}

// ============================================
// FALLBACK PRICING — Show static plans if API is unavailable
// ============================================
function generateFallbackPlans() {
    const plans = [
        {
            name: 'Basic', tier: 'basic', price: '499', duration: '1',
            description: 'Perfect for beginners',
            features: ['Access to gym floor', 'Locker room access', 'Basic equipment usage', 'Open during regular hours', 'Fitness assessment']
        },
        {
            name: 'Standard', tier: 'standard', price: '999', duration: '3',
            description: 'Great value for regulars',
            features: ['Everything in Basic', 'Group fitness classes', 'Cardio zone access', 'Nutrition consultation', 'Progress tracking', 'Extended hours']
        },
        {
            name: 'Premium', tier: 'premium', price: '1,999', duration: '6',
            description: 'The ultimate experience', popular: true,
            features: ['Everything in Standard', 'Personal trainer (2x/week)', 'Swimming pool access', 'Sauna & steam room', 'Diet plan', 'Priority booking', '24/7 access']
        },
        {
            name: 'VIP Elite', tier: 'vip', price: '4,999', duration: '12',
            description: 'Exclusive membership',
            features: ['Everything in Premium', 'Dedicated personal trainer', 'Private workout area', 'Spa & massage', 'Supplement consultation', 'Guest passes', 'Priority parking', 'Exclusive events', 'Free merchandise']
        }
    ];

    const tierColors = { basic: 'badge-basic', standard: 'badge-standard', premium: 'badge-premium', vip: 'badge-vip' };

    return plans.map((plan, i) => `
        <div class="pricing-card ${plan.popular ? 'popular' : ''} animate-fadeInUp" style="animation-delay: ${i * 0.1}s">
            <span class="pricing-tier badge ${tierColors[plan.tier]}">${plan.tier}</span>
            <h3>${plan.name}</h3>
            <div class="pricing-price">₹${plan.price} <span>/ ${plan.duration} mo</span></div>
            <p class="pricing-duration">${plan.description}</p>
            <ul class="pricing-features">
                ${plan.features.map(f => `<li>${f}</li>`).join('')}
            </ul>
            <a href="/register.html" class="btn ${plan.popular ? 'btn-primary' : 'btn-secondary'} w-full">
                ${plan.popular ? 'Get Started →' : 'Choose Plan'}
            </a>
        </div>
    `).join('');
}

// ============================================
// SMOOTH SCROLL — For anchor links
// ============================================
document.addEventListener('click', (e) => {
    if (e.target.matches('a[href^="#"]')) {
        e.preventDefault();
        const target = document.querySelector(e.target.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }

        // Close mobile menu if open
        const navLinks = document.getElementById('navLinks');
        if (navLinks) navLinks.classList.remove('open');
    }
});

// ============================================
// FORMAT HELPERS
// ============================================
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatCurrency(amount) {
    return '₹' + Number(amount).toLocaleString('en-IN');
}

// Get tier badge HTML
function getTierBadge(tier) {
    const colors = {
        basic: 'badge-basic',
        standard: 'badge-standard',
        premium: 'badge-premium',
        vip: 'badge-vip'
    };
    return `<span class="badge ${colors[tier] || 'badge-primary'}">${tier || 'N/A'}</span>`;
}

// Get status badge HTML
function getStatusBadge(status) {
    const colors = {
        active: 'badge-success',
        expired: 'badge-danger',
        frozen: 'badge-warning',
        cancelled: 'badge-danger',
        completed: 'badge-success',
        pending: 'badge-warning',
        failed: 'badge-danger',
        refunded: 'badge-accent'
    };
    return `<span class="badge ${colors[status] || 'badge-primary'}">${status || 'N/A'}</span>`;
}
