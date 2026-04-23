// ============================================
// dashboard.js — Member Dashboard Logic
// ============================================
// Handles: loading member data, stats, attendance, check-in/out

// ============================================
// PAGE INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    // Redirect to login if not authenticated
    if (!isLoggedIn()) {
        window.location.href = '/login.html';
        return;
    }

    // Load all dashboard data
    loadDashboard();
});

// ============================================
// LOAD DASHBOARD — Fetch all data for the member
// ============================================
async function loadDashboard() {
    const user = getUser();
    if (!user) return;

    // Update welcome message with user's name
    const userName = document.getElementById('userName');
    if (userName) userName.textContent = user.name;

    // Fetch member profile (includes plan info)
    try {
        const profileData = await apiRequest('/api/auth/me');

        if (profileData && profileData.success) {
            const { member } = profileData.data;

            // Update plan info
            const currentPlan = document.getElementById('currentPlan');
            const daysRemaining = document.getElementById('daysRemaining');
            const memberStatus = document.getElementById('memberStatus');

            if (member && member.planId) {
                currentPlan.textContent = member.planId.name || 'No Plan';
                daysRemaining.textContent = member.daysRemaining || 0;
            } else {
                currentPlan.textContent = 'No Plan';
                daysRemaining.textContent = '0';
            }

            memberStatus.textContent = member ? (member.status || 'Active').charAt(0).toUpperCase() + (member.status || 'active').slice(1) : 'Active';

            // Update membership info card
            updateMembershipInfo(profileData.data);
        }
    } catch (error) {
        console.error('Failed to load profile:', error);
    }

    // Load attendance data
    loadAttendance();
}

// ============================================
// LOAD ATTENDANCE — Get member's attendance history
// ============================================
async function loadAttendance() {
    const attendanceList = document.getElementById('attendanceList');
    if (!attendanceList) return;

    try {
        const data = await apiRequest('/api/attendance/my');

        if (data && data.success) {
            // Update total visits stat
            const totalVisits = document.getElementById('totalVisits');
            if (totalVisits) totalVisits.textContent = data.count || 0;

            // Update check-in button based on active session
            updateCheckInButton(data.activeSession);

            if (data.data.length > 0) {
                // Show last 10 attendance records
                attendanceList.innerHTML = `
                    <div class="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Check In</th>
                                    <th>Check Out</th>
                                    <th>Duration</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${data.data.slice(0, 10).map(record => `
                                    <tr>
                                        <td>${formatDate(record.checkIn)}</td>
                                        <td>${new Date(record.checkIn).toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'})}</td>
                                        <td>${record.checkOut
                                            ? new Date(record.checkOut).toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'})
                                            : '<span class="badge badge-success">Active</span>'
                                        }</td>
                                        <td>${record.duration ? record.duration + ' min' : '—'}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                `;
            } else {
                attendanceList.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">🏃</div>
                        <h3>No Attendance Records</h3>
                        <p>Start checking in to track your gym visits!</p>
                    </div>
                `;
            }
        }
    } catch (error) {
        console.error('Failed to load attendance:', error);
        attendanceList.innerHTML = '<p style="color:var(--text-tertiary); text-align:center;">Failed to load attendance data.</p>';
    }
}

// ============================================
// UPDATE MEMBERSHIP INFO — Display plan details
// ============================================
function updateMembershipInfo(data) {
    const infoDiv = document.getElementById('membershipInfo');
    if (!infoDiv) return;

    const { user, member } = data;

    infoDiv.innerHTML = `
        <div style="display:flex; flex-direction:column; gap: var(--space-md);">
            <div>
                <div style="font-size:0.75rem; color:var(--text-tertiary); text-transform:uppercase; letter-spacing:0.05em;">Member Since</div>
                <div style="font-weight:600; margin-top:4px;">${formatDate(user.joinDate)}</div>
            </div>
            <div>
                <div style="font-size:0.75rem; color:var(--text-tertiary); text-transform:uppercase; letter-spacing:0.05em;">Plan</div>
                <div style="font-weight:600; margin-top:4px;">
                    ${member && member.planId ? `${member.planId.name} ${getTierBadge(member.planId.tier)}` : 'No Active Plan'}
                </div>
            </div>
            <div>
                <div style="font-size:0.75rem; color:var(--text-tertiary); text-transform:uppercase; letter-spacing:0.05em;">Status</div>
                <div style="margin-top:4px;">
                    ${getStatusBadge(member ? member.status : 'active')}
                </div>
            </div>
            <div>
                <div style="font-size:0.75rem; color:var(--text-tertiary); text-transform:uppercase; letter-spacing:0.05em;">Expires</div>
                <div style="font-weight:600; margin-top:4px;">${member && member.endDate ? formatDate(member.endDate) : 'No Expiry Date'}</div>
            </div>
            <div style="padding-top: var(--space-md); border-top: 1px solid var(--border);">
                <a href="/profile.html" class="btn btn-secondary btn-sm w-full">Edit Profile →</a>
            </div>
        </div>
    `;
}

// ============================================
// CHECK-IN / CHECK-OUT HANDLER
// ============================================
let activeSessionId = null;

function updateCheckInButton(activeSession) {
    const label = document.getElementById('checkInLabel');
    const card = label ? label.closest('.quick-action-card') : null;

    if (activeSession) {
        activeSessionId = activeSession._id;
        if (label) label.textContent = 'Check Out';
        if (card) {
            card.querySelector('.action-icon').textContent = '🚪';
        }
    } else {
        activeSessionId = null;
        if (label) label.textContent = 'Check In';
        if (card) {
            card.querySelector('.action-icon').textContent = '✅';
        }
    }
}

async function handleCheckIn() {
    if (activeSessionId) {
        // Check out from active session
        const data = await apiRequest(`/api/attendance/check-out/${activeSessionId}`, {
            method: 'PUT'
        });

        if (data && data.success) {
            showToast(data.message, 'success');
            activeSessionId = null;
            loadAttendance(); // Refresh attendance list
        } else {
            showToast(data?.message || 'Check-out failed', 'error');
        }
    } else {
        // Check in to gym
        const data = await apiRequest('/api/attendance/check-in', {
            method: 'POST',
            body: JSON.stringify({})
        });

        if (data && data.success) {
            showToast(data.message, 'success');
            loadAttendance(); // Refresh attendance list
        } else {
            showToast(data?.message || 'Check-in failed', 'error');
        }
    }
}
