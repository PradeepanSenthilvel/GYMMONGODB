// ============================================
// admin-members.js — Full CRUD for Member Management
// ============================================
// Demonstrates: Create, Read, Update, Delete operations on MongoDB
// through the REST API. This is the core of the admin portal.

let deleteMemberId = null; // Stores ID of member being deleted
let searchTimeout = null;  // Debounce timer for search

// ============================================
// PAGE INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    if (!isLoggedIn() || !isAdmin()) {
        window.location.href = '/login.html';
        return;
    }
    loadMembers();   // Load the members table
    loadPlansForDropdown(); // Load plans for the dropdown
});

// ============================================
// READ — Load All Members
// ============================================
// Fetches all members from the API with optional search and status filters.
// This calls GET /api/members which queries MongoDB.
async function loadMembers() {
    const container = document.getElementById('membersTableContainer');
    const search = document.getElementById('searchInput').value.trim();
    const status = document.getElementById('statusFilter').value;

    // Build query string for filters
    let queryParams = `?status=${status}`;
    if (search) queryParams += `&search=${encodeURIComponent(search)}`;

    const data = await apiRequest(`/api/members${queryParams}`);

    if (data && data.success) {
        if (data.data.length > 0) {
            // Build the members table
            container.innerHTML = `
                <table>
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Plan</th>
                            <th>Status</th>
                            <th>Joined</th>
                            <th style="text-align:center;">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.data.map(member => `
                            <tr>
                                <td>
                                    <div style="display:flex; align-items:center; gap:0.6rem;">
                                        <div style="width:32px; height:32px; border-radius:50%; background:var(--gradient-primary); display:flex; align-items:center; justify-content:center; font-size:0.8rem; font-weight:700; color:white; flex-shrink:0;">
                                            ${member.userId ? member.userId.name.charAt(0).toUpperCase() : '?'}
                                        </div>
                                        <span style="font-weight:600; color:var(--text-primary);">${member.userId ? member.userId.name : 'Unknown'}</span>
                                    </div>
                                </td>
                                <td>${member.userId ? member.userId.email : '—'}</td>
                                <td>${member.userId ? (member.userId.phone || '—') : '—'}</td>
                                <td>${member.planId ? getTierBadge(member.planId.tier) : '<span class="badge badge-basic">none</span>'}</td>
                                <td>${getStatusBadge(member.status)}</td>
                                <td>${member.userId ? formatDate(member.userId.joinDate) : '—'}</td>
                                <td style="text-align:center;">
                                    <div style="display:flex; gap:0.4rem; justify-content:center;">
                                        <button class="btn btn-secondary btn-sm" onclick="openEditMemberModal('${member._id}')" title="Edit">✏️</button>
                                        <button class="btn btn-danger btn-sm" onclick="openDeleteModal('${member._id}')" title="Delete">🗑️</button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">👥</div>
                    <h3>No Members Found</h3>
                    <p>No members match your current filters. Try adjusting your search.</p>
                </div>
            `;
        }
    } else {
        container.innerHTML = '<div class="empty-state"><p>Failed to load members.</p></div>';
    }
}

// ============================================
// SEARCH DEBOUNCE — Wait 300ms before searching
// ============================================
function debounceSearch() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => loadMembers(), 300);
}

// ============================================
// LOAD PLANS FOR DROPDOWN
// ============================================
async function loadPlansForDropdown() {
    const select = document.getElementById('memberPlan');
    if (!select) return;

    try {
        const response = await fetch('/api/plans');
        const data = await response.json();

        if (data.success) {
            // Keep the default "No Plan" option and add plans from API
            const defaultOption = select.querySelector('option[value=""]');
            select.innerHTML = '';
            select.appendChild(defaultOption);

            data.data.forEach(plan => {
                const option = document.createElement('option');
                option.value = plan._id;
                option.textContent = `${plan.name} — ₹${plan.price.toLocaleString()} / ${plan.duration} mo`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.log('Could not load plans for dropdown');
    }
}

// ============================================
// CREATE — Add New Member Modal
// ============================================
function openAddMemberModal() {
    document.getElementById('memberModalTitle').textContent = 'Add New Member';
    document.getElementById('memberSubmitBtn').textContent = 'Add Member';
    document.getElementById('editMemberId').value = '';

    // Reset form
    document.getElementById('memberForm').reset();

    // Show password field (only for new members)
    document.getElementById('passwordGroup').style.display = 'block';
    // Enable email field
    document.getElementById('memberEmail').disabled = false;

    // Show modal
    document.getElementById('memberModal').classList.add('active');
}

// ============================================
// UPDATE — Edit Member Modal
// ============================================
// Loads existing member data into the form for editing.
async function openEditMemberModal(memberId) {
    document.getElementById('memberModalTitle').textContent = 'Edit Member';
    document.getElementById('memberSubmitBtn').textContent = 'Save Changes';
    document.getElementById('editMemberId').value = memberId;

    // Hide password field (can't change password via edit)
    document.getElementById('passwordGroup').style.display = 'none';

    // Fetch member data from API — READ operation
    const data = await apiRequest(`/api/members/${memberId}`);

    if (data && data.success) {
        const member = data.data;
        document.getElementById('memberName').value = member.userId ? member.userId.name : '';
        document.getElementById('memberEmail').value = member.userId ? member.userId.email : '';
        document.getElementById('memberEmail').disabled = true; // Can't change email
        document.getElementById('memberPhone').value = member.userId ? (member.userId.phone || '') : '';
        document.getElementById('memberPlan').value = member.planId ? member.planId._id : '';
        document.getElementById('memberStatus').value = member.status || 'active';
    }

    document.getElementById('memberModal').classList.add('active');
}

function closeMemberModal() {
    document.getElementById('memberModal').classList.remove('active');
}

// ============================================
// SUBMIT — Create or Update Member
// ============================================
// This function handles both creating new members and updating existing ones,
// demonstrating POST (create) and PUT (update) operations.
async function handleMemberSubmit(event) {
    event.preventDefault();

    const memberId = document.getElementById('editMemberId').value;
    const submitBtn = document.getElementById('memberSubmitBtn');
    submitBtn.disabled = true;

    const memberData = {
        name: document.getElementById('memberName').value.trim(),
        email: document.getElementById('memberEmail').value.trim(),
        phone: document.getElementById('memberPhone').value.trim(),
        planId: document.getElementById('memberPlan').value || null,
        status: document.getElementById('memberStatus').value
    };

    let data;

    if (memberId) {
        // UPDATE operation — PUT request to update existing member
        data = await apiRequest(`/api/members/${memberId}`, {
            method: 'PUT',
            body: JSON.stringify(memberData)
        });
    } else {
        // CREATE operation — POST request to create new member
        memberData.password = document.getElementById('memberPassword').value || 'member123';
        data = await apiRequest('/api/members', {
            method: 'POST',
            body: JSON.stringify(memberData)
        });
    }

    if (data && data.success) {
        showToast(data.message, 'success');
        closeMemberModal();
        loadMembers(); // Refresh the table
    } else {
        showToast(data?.message || 'Operation failed.', 'error');
    }

    submitBtn.disabled = false;
}

// ============================================
// DELETE — Remove Member
// ============================================
function openDeleteModal(memberId) {
    deleteMemberId = memberId;
    document.getElementById('deleteModal').classList.add('active');
}

function closeDeleteModal() {
    deleteMemberId = null;
    document.getElementById('deleteModal').classList.remove('active');
}

// DELETE operation — Removes the member document from MongoDB
async function confirmDelete() {
    if (!deleteMemberId) return;

    const btn = document.getElementById('confirmDeleteBtn');
    btn.disabled = true;
    btn.textContent = 'Deleting...';

    const data = await apiRequest(`/api/members/${deleteMemberId}`, {
        method: 'DELETE'
    });

    if (data && data.success) {
        showToast(data.message, 'success');
        closeDeleteModal();
        loadMembers(); // Refresh the table
    } else {
        showToast(data?.message || 'Delete failed.', 'error');
    }

    btn.disabled = false;
    btn.textContent = 'Delete Member';
}
