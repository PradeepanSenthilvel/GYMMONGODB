// ============================================
// profile.js — Profile Page Logic
// ============================================
// Loads and updates the member's profile information.
// Demonstrates: GET (read) and PUT (update) operations.

document.addEventListener('DOMContentLoaded', () => {
    if (!isLoggedIn()) {
        window.location.href = '/login.html';
        return;
    }
    loadProfile();
});

// ============================================
// LOAD PROFILE — Fetch current user data from API
// ============================================
async function loadProfile() {
    const data = await apiRequest('/api/auth/me');

    if (data && data.success) {
        const { user, member } = data.data;

        // Fill in personal info fields
        document.getElementById('profileName').value = user.name || '';
        document.getElementById('profileEmail').value = user.email || '';
        document.getElementById('profilePhone').value = user.phone || '';

        // Fill in emergency contact fields
        if (member && member.emergencyContact) {
            document.getElementById('ecName').value = member.emergencyContact.name || '';
            document.getElementById('ecPhone').value = member.emergencyContact.phone || '';
            document.getElementById('ecRelation').value = member.emergencyContact.relation || '';
        }

        // Fill in health info fields
        if (member && member.healthInfo) {
            document.getElementById('healthHeight').value = member.healthInfo.height || '';
            document.getElementById('healthWeight').value = member.healthInfo.weight || '';
            document.getElementById('healthBlood').value = member.healthInfo.bloodGroup || '';
            document.getElementById('healthConditions').value = member.healthInfo.conditions || '';
        }

        // Fill in goals
        if (member && member.goals && member.goals.length > 0) {
            document.getElementById('goals').value = member.goals.join(', ');
        }
    }
}

// ============================================
// UPDATE PROFILE — Send updated data to API
// ============================================
async function handleProfileUpdate(event) {
    event.preventDefault();

    const saveBtn = document.getElementById('saveProfileBtn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

    // Gather form data
    const profileData = {
        name: document.getElementById('profileName').value.trim(),
        phone: document.getElementById('profilePhone').value.trim(),
        emergencyContact: {
            name: document.getElementById('ecName').value.trim(),
            phone: document.getElementById('ecPhone').value.trim(),
            relation: document.getElementById('ecRelation').value.trim()
        },
        healthInfo: {
            height: parseFloat(document.getElementById('healthHeight').value) || 0,
            weight: parseFloat(document.getElementById('healthWeight').value) || 0,
            bloodGroup: document.getElementById('healthBlood').value,
            conditions: document.getElementById('healthConditions').value.trim()
        },
        goals: document.getElementById('goals').value
            .split(',')
            .map(g => g.trim())
            .filter(g => g.length > 0) // Remove empty strings
    };

    // Send PUT request to update profile
    const data = await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profileData)
    });

    if (data && data.success) {
        showToast('Profile updated successfully! ✅', 'success');

        // Update stored user name
        const user = getUser();
        if (user) {
            user.name = profileData.name;
            localStorage.setItem('gym_user', JSON.stringify(user));
        }
    } else {
        showToast(data?.message || 'Failed to update profile.', 'error');
    }

    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Changes';
}
