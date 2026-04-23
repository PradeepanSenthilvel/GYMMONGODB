// ============================================
// admin-payments.js — Payment Management
// ============================================
// Handles payment listing, recording, and filtering.

document.addEventListener('DOMContentLoaded', () => {
    if (!isLoggedIn() || !isAdmin()) {
        window.location.href = '/login.html';
        return;
    }
    loadPayments();
    loadMembersForDropdown();
    loadPlansForPaymentDropdown();
});

// ============================================
// READ — Load All Payments
// ============================================
async function loadPayments() {
    const container = document.getElementById('paymentsTableContainer');
    const status = document.getElementById('paymentStatusFilter').value;
    const method = document.getElementById('paymentMethodFilter').value;

    let query = `?status=${status}&method=${method}`;
    const data = await apiRequest(`/api/payments${query}`);

    if (data && data.success) {
        if (data.data.length > 0) {
            container.innerHTML = `
                <table>
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Amount</th>
                            <th>Plan</th>
                            <th>Method</th>
                            <th>Status</th>
                            <th>Date</th>
                            <th>Transaction ID</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.data.map(payment => `
                            <tr>
                                <td style="font-weight:600; color:var(--text-primary);">
                                    ${payment.memberId && payment.memberId.userId ? payment.memberId.userId.name : 'Unknown'}
                                </td>
                                <td style="font-weight:700; color:var(--primary);">${formatCurrency(payment.amount)}</td>
                                <td>${payment.planId ? getTierBadge(payment.planId.tier) : '—'}</td>
                                <td><span class="badge badge-accent">${payment.method}</span></td>
                                <td>${getStatusBadge(payment.status)}</td>
                                <td>${formatDate(payment.paymentDate)}</td>
                                <td style="font-size:0.8rem; color:var(--text-tertiary);">${payment.transactionId || '—'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">💳</div>
                    <h3>No Payments Found</h3>
                    <p>No payments match your current filters.</p>
                </div>
            `;
        }
    }
}

// ============================================
// LOAD MEMBERS FOR DROPDOWN
// ============================================
async function loadMembersForDropdown() {
    const select = document.getElementById('paymentMember');
    if (!select) return;

    const data = await apiRequest('/api/members?status=all');

    if (data && data.success) {
        data.data.forEach(member => {
            if (member.userId) {
                const option = document.createElement('option');
                option.value = member._id;
                option.textContent = `${member.userId.name} (${member.userId.email})`;
                select.appendChild(option);
            }
        });
    }
}

// ============================================
// LOAD PLANS FOR DROPDOWN
// ============================================
async function loadPlansForPaymentDropdown() {
    const select = document.getElementById('paymentPlan');
    if (!select) return;

    try {
        const response = await fetch('/api/plans');
        const data = await response.json();

        if (data.success) {
            data.data.forEach(plan => {
                const option = document.createElement('option');
                option.value = plan._id;
                option.textContent = `${plan.name} — ₹${plan.price.toLocaleString()}`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.log('Could not load plans');
    }
}

// ============================================
// MODAL CONTROLS
// ============================================
function openAddPaymentModal() {
    document.getElementById('paymentModalTitle').textContent = 'Record New Payment';
    document.getElementById('paymentSubmitBtn').textContent = 'Record Payment';
    document.getElementById('editPaymentId').value = '';
    document.getElementById('paymentForm').reset();
    document.getElementById('paymentModal').classList.add('active');
}

function closePaymentModal() {
    document.getElementById('paymentModal').classList.remove('active');
}

// ============================================
// CREATE — Record a Payment
// ============================================
async function handlePaymentSubmit(event) {
    event.preventDefault();

    const submitBtn = document.getElementById('paymentSubmitBtn');
    submitBtn.disabled = true;

    const paymentData = {
        memberId: document.getElementById('paymentMember').value,
        amount: parseFloat(document.getElementById('paymentAmount').value),
        planId: document.getElementById('paymentPlan').value || null,
        method: document.getElementById('paymentMethod').value,
        status: document.getElementById('paymentStatus').value,
        transactionId: document.getElementById('paymentTxnId').value.trim(),
        notes: document.getElementById('paymentNotes').value.trim()
    };

    // CREATE operation — POST to record new payment
    const data = await apiRequest('/api/payments', {
        method: 'POST',
        body: JSON.stringify(paymentData)
    });

    if (data && data.success) {
        showToast(data.message, 'success');
        closePaymentModal();
        loadPayments();
    } else {
        showToast(data?.message || 'Failed to record payment.', 'error');
    }

    submitBtn.disabled = false;
}
