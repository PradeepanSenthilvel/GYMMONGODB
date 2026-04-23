// ============================================
// admin.js — Admin Dashboard Logic
// ============================================
// Handles: loading dashboard stats, revenue chart, recent members.
// Uses MongoDB aggregation data and Chart.js for visualization.

document.addEventListener('DOMContentLoaded', () => {
    // Check auth — must be logged in AND be admin
    if (!isLoggedIn() || !isAdmin()) {
        window.location.href = '/login.html';
        return;
    }
    loadAdminDashboard();
});

// ============================================
// LOAD ADMIN DASHBOARD
// ============================================
async function loadAdminDashboard() {
    await Promise.all([
        loadStats(),
        loadRevenueChart(),
        loadRecentMembers()
    ]);
}

// ============================================
// LOAD STATS — Fetch aggregate statistics
// ============================================
// This calls the dashboard/stats endpoint which uses MongoDB aggregation
async function loadStats() {
    const data = await apiRequest('/api/dashboard/stats');

    if (data && data.success) {
        const s = data.data;
        document.getElementById('statTotalMembers').textContent = s.totalMembers || 0;
        document.getElementById('statActiveMembers').textContent = s.activeMembers || 0;
        document.getElementById('statTotalRevenue').textContent = formatCurrency(s.totalRevenue || 0);
        document.getElementById('statTodayAttendance').textContent = s.todayAttendance || 0;
        document.getElementById('statTotalPlans').textContent = s.totalPlans || 0;
        document.getElementById('statExpiredMembers').textContent = s.expiredMembers || 0;
        document.getElementById('statFrozenMembers').textContent = s.frozenMembers || 0;
        document.getElementById('statPendingPayments').textContent = s.pendingPayments || 0;
    }
}

// ============================================
// LOAD REVENUE CHART — Monthly revenue via MongoDB aggregation
// ============================================
// The data comes from the aggregate pipeline in routes/dashboard.js
async function loadRevenueChart() {
    const data = await apiRequest('/api/dashboard/revenue-chart');

    const canvas = document.getElementById('revenueChart');
    if (!canvas) return;

    // Prepare chart data
    let labels = [];
    let amounts = [];

    if (data && data.success && data.data.length > 0) {
        labels = data.data.map(d => d._id); // Month labels (YYYY-MM)
        amounts = data.data.map(d => d.totalAmount);
    } else {
        // Show placeholder data if no payments yet
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
        labels = months;
        amounts = [0, 0, 0, 0, 0, 0];
    }

    // Create Chart.js bar chart
    new Chart(canvas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Revenue (₹)',
                data: amounts,
                backgroundColor: 'rgba(255, 107, 53, 0.6)',
                borderColor: '#ff6b35',
                borderWidth: 2,
                borderRadius: 6,
                barThickness: 30
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#a0a0b8', font: { family: 'Inter' } }
                }
            },
            scales: {
                x: {
                    ticks: { color: '#6c6c80' },
                    grid: { color: 'rgba(255,255,255,0.05)' }
                },
                y: {
                    ticks: {
                        color: '#6c6c80',
                        callback: (v) => '₹' + v.toLocaleString()
                    },
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    beginAtZero: true
                }
            }
        }
    });
}

// ============================================
// LOAD RECENT MEMBERS — Show latest 5 members
// ============================================
async function loadRecentMembers() {
    const container = document.getElementById('recentMembersList');
    if (!container) return;

    const data = await apiRequest('/api/dashboard/recent-members');

    if (data && data.success && data.data.length > 0) {
        container.innerHTML = data.data.map(member => `
            <div style="display:flex; align-items:center; justify-content:space-between; padding:0.7rem 0; border-bottom:1px solid var(--border);">
                <div style="display:flex; align-items:center; gap:0.75rem;">
                    <div style="width:36px; height:36px; border-radius:50%; background:var(--gradient-primary); display:flex; align-items:center; justify-content:center; font-size:0.85rem; font-weight:700; color:white;">
                        ${member.userId ? member.userId.name.charAt(0).toUpperCase() : '?'}
                    </div>
                    <div>
                        <div style="font-weight:600; font-size:0.9rem;">${member.userId ? member.userId.name : 'Unknown'}</div>
                        <div style="font-size:0.75rem; color:var(--text-tertiary);">${member.userId ? member.userId.email : ''}</div>
                    </div>
                </div>
                <div>
                    ${getStatusBadge(member.status)}
                </div>
            </div>
        `).join('');
    } else {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">👥</div>
                <h3>No Members Yet</h3>
                <p>Members will appear here when they register.</p>
            </div>
        `;
    }
}
