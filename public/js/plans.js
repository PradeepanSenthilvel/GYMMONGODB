// ============================================
// plans.js — Plans Page Logic
// ============================================
// Loads subscription plans from the API and renders them.

document.addEventListener('DOMContentLoaded', () => {
    loadPlans();
});

// ============================================
// LOAD PLANS — Fetch and display all plans
// ============================================
async function loadPlans() {
    const container = document.getElementById('plansContainer');
    if (!container) return;

    try {
        const response = await fetch('/api/plans');
        const data = await response.json();

        if (data.success && data.data.length > 0) {
            container.innerHTML = data.data.map((plan, index) => {
                const isPopular = plan.tier === 'premium';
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
                        <p class="pricing-duration">${plan.description || ''}</p>
                        <ul class="pricing-features">
                            ${plan.features.map(f => `<li>${f}</li>`).join('')}
                        </ul>
                        <a href="/register.html?plan=${plan._id}"
                           class="btn ${isPopular ? 'btn-primary' : 'btn-secondary'} w-full">
                            ${isLoggedIn() ? 'Subscribe Now' : 'Register & Subscribe'}
                        </a>
                    </div>
                `;
            }).join('');
        } else {
            container.innerHTML = generateFallbackPlans();
        }
    } catch (error) {
        console.log('API not available, showing static plans');
        container.innerHTML = generateFallbackPlans();
    }
}
