// ============================================
// admin-plans.js — Plans CRUD Management
// ============================================
// Full CRUD for subscription plans.

let deletePlanId = null;

document.addEventListener('DOMContentLoaded', () => {
    if (!isLoggedIn() || !isAdmin()) {
        window.location.href = '/login.html';
        return;
    }
    loadAdminPlans();
});

// ============================================
// READ — Load All Plans
// ============================================
async function loadAdminPlans() {
    const container = document.getElementById('plansGrid');

    const data = await apiRequest('/api/plans');

    if (data && data.success && data.data.length > 0) {
        const tierColors = { basic: 'badge-basic', standard: 'badge-standard', premium: 'badge-premium', vip: 'badge-vip' };

        container.innerHTML = data.data.map((plan, i) => `
            <div class="pricing-card animate-fadeInUp" style="animation-delay: ${i * 0.05}s; text-align:left;">
                <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom: var(--space-md);">
                    <div>
                        <span class="badge ${tierColors[plan.tier] || 'badge-primary'}" style="margin-bottom:0.5rem; display:inline-block;">${plan.tier}</span>
                        <h3 style="margin-bottom:4px;">${plan.name}</h3>
                        <div class="pricing-price" style="font-size:1.5rem;">₹${plan.price.toLocaleString()} <span>/ ${plan.duration} mo</span></div>
                    </div>
                    <span class="badge ${plan.isActive ? 'badge-success' : 'badge-danger'}">${plan.isActive ? 'Active' : 'Inactive'}</span>
                </div>

                <p style="font-size:0.85rem; color:var(--text-tertiary); margin-bottom: var(--space-md);">${plan.description || 'No description'}</p>

                <div style="margin-bottom: var(--space-lg);">
                    <div style="font-size:0.75rem; font-weight:600; color:var(--text-tertiary); text-transform:uppercase; margin-bottom:0.5rem;">Features</div>
                    <ul class="pricing-features" style="margin-bottom:0;">
                        ${plan.features.map(f => `<li>${f}</li>`).join('')}
                    </ul>
                </div>

                <div style="font-size:0.8rem; color:var(--text-tertiary); margin-bottom: var(--space-md);">
                    Max Members: ${plan.maxMembers || 'Unlimited'}
                </div>

                <div style="display:flex; gap:0.5rem;">
                    <button class="btn btn-secondary btn-sm" onclick="openEditPlanModal('${plan._id}')" style="flex:1;">✏️ Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="openDeletePlanModal('${plan._id}')" style="flex:1;">🗑️ Delete</button>
                </div>
            </div>
        `).join('');
    } else {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <div class="empty-icon">🎯</div>
                <h3>No Plans Yet</h3>
                <p>Create your first subscription plan to get started.</p>
            </div>
        `;
    }
}

// ============================================
// CREATE — Open Add Plan Modal
// ============================================
function openAddPlanModal() {
    document.getElementById('planModalTitle').textContent = 'Create New Plan';
    document.getElementById('planSubmitBtn').textContent = 'Create Plan';
    document.getElementById('editPlanId').value = '';
    document.getElementById('planForm').reset();
    document.getElementById('planModal').classList.add('active');
}

// ============================================
// UPDATE — Open Edit Plan Modal
// ============================================
async function openEditPlanModal(planId) {
    document.getElementById('planModalTitle').textContent = 'Edit Plan';
    document.getElementById('planSubmitBtn').textContent = 'Save Changes';
    document.getElementById('editPlanId').value = planId;

    // Fetch plan data — READ operation
    const data = await apiRequest(`/api/plans/${planId}`);

    if (data && data.success) {
        const plan = data.data;
        document.getElementById('planName').value = plan.name;
        document.getElementById('planTier').value = plan.tier;
        document.getElementById('planPrice').value = plan.price;
        document.getElementById('planDuration').value = plan.duration;
        document.getElementById('planMaxMembers').value = plan.maxMembers || '';
        document.getElementById('planDescription').value = plan.description || '';
        document.getElementById('planFeatures').value = (plan.features || []).join('\n');
    }

    document.getElementById('planModal').classList.add('active');
}

function closePlanModal() {
    document.getElementById('planModal').classList.remove('active');
}

// ============================================
// SUBMIT — Create or Update Plan
// ============================================
async function handlePlanSubmit(event) {
    event.preventDefault();

    const planId = document.getElementById('editPlanId').value;
    const submitBtn = document.getElementById('planSubmitBtn');
    submitBtn.disabled = true;

    const planData = {
        name: document.getElementById('planName').value.trim(),
        tier: document.getElementById('planTier').value,
        price: parseFloat(document.getElementById('planPrice').value),
        duration: parseInt(document.getElementById('planDuration').value),
        maxMembers: parseInt(document.getElementById('planMaxMembers').value) || 0,
        description: document.getElementById('planDescription').value.trim(),
        features: document.getElementById('planFeatures').value
            .split('\n')
            .map(f => f.trim())
            .filter(f => f.length > 0)
    };

    let data;
    if (planId) {
        // UPDATE operation — PUT
        data = await apiRequest(`/api/plans/${planId}`, {
            method: 'PUT',
            body: JSON.stringify(planData)
        });
    } else {
        // CREATE operation — POST
        data = await apiRequest('/api/plans', {
            method: 'POST',
            body: JSON.stringify(planData)
        });
    }

    if (data && data.success) {
        showToast(data.message, 'success');
        closePlanModal();
        loadAdminPlans();
    } else {
        showToast(data?.message || 'Operation failed.', 'error');
    }

    submitBtn.disabled = false;
}

// ============================================
// DELETE — Remove Plan
// ============================================
function openDeletePlanModal(planId) {
    deletePlanId = planId;
    document.getElementById('deletePlanModal').classList.add('active');
}

function closeDeletePlanModal() {
    deletePlanId = null;
    document.getElementById('deletePlanModal').classList.remove('active');
}

async function confirmDeletePlan() {
    if (!deletePlanId) return;

    const btn = document.getElementById('confirmDeletePlanBtn');
    btn.disabled = true;
    btn.textContent = 'Deleting...';

    const data = await apiRequest(`/api/plans/${deletePlanId}`, { method: 'DELETE' });

    if (data && data.success) {
        showToast(data.message, 'success');
        closeDeletePlanModal();
        loadAdminPlans();
    } else {
        showToast(data?.message || 'Delete failed.', 'error');
    }

    btn.disabled = false;
    btn.textContent = 'Delete Plan';
}
