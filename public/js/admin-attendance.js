// ============================================
// admin-attendance.js — Attendance Management
// ============================================
// Handles today's attendance display, manual check-in/out for admins.

document.addEventListener('DOMContentLoaded', () => {
    if (!isLoggedIn() || !isAdmin()) {
        window.location.href = '/login.html';
        return;
    }
    loadTodayAttendance();
    loadMembersForCheckIn();
});

// ============================================
// READ — Load Today's Attendance
// ============================================
// Calls GET /api/attendance/today which uses date range query in MongoDB
async function loadTodayAttendance() {
    const container = document.getElementById('attendanceTableContainer');

    const data = await apiRequest('/api/attendance/today');

    if (data && data.success) {
        // Update stats
        const todayCount = document.getElementById('todayCount');
        const activeNow = document.getElementById('activeNow');

        todayCount.textContent = data.count || 0;
        activeNow.textContent = data.data.filter(a => !a.checkOut).length;

        if (data.data.length > 0) {
            container.innerHTML = `
                <table>
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Check In</th>
                            <th>Check Out</th>
                            <th>Duration</th>
                            <th>Status</th>
                            <th style="text-align:center;">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.data.map(record => `
                            <tr>
                                <td style="font-weight:600; color:var(--text-primary);">
                                    ${record.memberId && record.memberId.userId ? record.memberId.userId.name : 'Unknown'}
                                </td>
                                <td>${new Date(record.checkIn).toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'})}</td>
                                <td>${record.checkOut
                                    ? new Date(record.checkOut).toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'})
                                    : '—'
                                }</td>
                                <td>${record.duration ? record.duration + ' min' : '—'}</td>
                                <td>
                                    ${record.checkOut
                                        ? '<span class="badge badge-basic">Completed</span>'
                                        : '<span class="badge badge-success">● Active</span>'
                                    }
                                </td>
                                <td style="text-align:center;">
                                    ${!record.checkOut
                                        ? `<button class="btn btn-accent btn-sm" onclick="handleCheckOut('${record._id}')">Check Out</button>`
                                        : `<button class="btn btn-danger btn-sm" onclick="handleDeleteAttendance('${record._id}')">🗑️</button>`
                                    }
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">✅</div>
                    <h3>No Check-ins Today</h3>
                    <p>Members haven't checked in yet today.</p>
                </div>
            `;
        }
    }
}

// ============================================
// LOAD MEMBERS FOR CHECK-IN DROPDOWN
// ============================================
async function loadMembersForCheckIn() {
    const select = document.getElementById('checkInMember');
    if (!select) return;

    const data = await apiRequest('/api/members?status=active');

    if (data && data.success) {
        data.data.forEach(member => {
            if (member.userId) {
                const option = document.createElement('option');
                option.value = member._id;
                option.textContent = member.userId.name;
                select.appendChild(option);
            }
        });
    }
}

// ============================================
// MANUAL CHECK-IN
// ============================================
function openCheckInModal() {
    document.getElementById('checkInForm').reset();
    document.getElementById('checkInModal').classList.add('active');
}

function closeCheckInModal() {
    document.getElementById('checkInModal').classList.remove('active');
}

async function handleManualCheckIn(event) {
    event.preventDefault();

    const memberId = document.getElementById('checkInMember').value;

    const data = await apiRequest('/api/attendance/check-in', {
        method: 'POST',
        body: JSON.stringify({ memberId })
    });

    if (data && data.success) {
        showToast(data.message, 'success');
        closeCheckInModal();
        loadTodayAttendance();
    } else {
        showToast(data?.message || 'Check-in failed.', 'error');
    }
}

// ============================================
// CHECK-OUT
// ============================================
async function handleCheckOut(attendanceId) {
    const data = await apiRequest(`/api/attendance/check-out/${attendanceId}`, {
        method: 'PUT'
    });

    if (data && data.success) {
        showToast(data.message, 'success');
        loadTodayAttendance();
    } else {
        showToast(data?.message || 'Check-out failed.', 'error');
    }
}

// ============================================
// DELETE ATTENDANCE RECORD
// ============================================
async function handleDeleteAttendance(attendanceId) {
    if (!confirm('Are you sure you want to delete this attendance record?')) return;

    const data = await apiRequest(`/api/attendance/${attendanceId}`, {
        method: 'DELETE'
    });

    if (data && data.success) {
        showToast('Attendance record deleted.', 'success');
        loadTodayAttendance();
    } else {
        showToast(data?.message || 'Delete failed.', 'error');
    }
}
