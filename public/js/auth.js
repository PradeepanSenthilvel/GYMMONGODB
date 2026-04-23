// ============================================
// auth.js — Authentication Logic (Login & Register)
// ============================================
// Handles login form submission, registration form submission,
// password strength checking, and JWT token management.

// ============================================
// LOGIN HANDLER
// ============================================
// Called when the login form is submitted.
// Sends email and password to the API and stores the JWT token.
async function handleLogin(event) {
    event.preventDefault(); // Prevent default form submission (page reload)

    const loginBtn = document.getElementById('loginBtn');
    const errorDiv = document.getElementById('loginError');

    // Get form values
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    // Validate inputs
    if (!email || !password) {
        showError(errorDiv, 'Please fill in all fields.');
        return;
    }

    // Show loading state on button
    loginBtn.disabled = true;
    loginBtn.textContent = 'Logging in...';

    try {
        // Send POST request to login API
        // The API will verify credentials and return a JWT token
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }) // Send as JSON
        });

        const data = await response.json();

        if (data.success) {
            // ✅ Login successful!
            // Store JWT token and user data in localStorage
            localStorage.setItem('gym_token', data.data.token);
            localStorage.setItem('gym_user', JSON.stringify({
                _id: data.data._id,
                name: data.data.name,
                email: data.data.email,
                role: data.data.role
            }));

            showToast('Login successful! Redirecting...', 'success');

            // Redirect based on role
            setTimeout(() => {
                if (data.data.role === 'admin') {
                    window.location.href = '/admin/index.html'; // Admin goes to admin panel
                } else {
                    window.location.href = '/dashboard.html'; // Member goes to dashboard
                }
            }, 800);
        } else {
            // ❌ Login failed — show error message
            showError(errorDiv, data.message || 'Login failed. Please try again.');
        }
    } catch (error) {
        console.error('Login error:', error);
        showError(errorDiv, 'Network error. Please check your connection.');
    } finally {
        // Reset button state
        loginBtn.disabled = false;
        loginBtn.textContent = 'Log In';
    }
}

// ============================================
// REGISTER HANDLER
// ============================================
// Called when the registration form is submitted.
// Creates a new user account and automatically logs them in.
async function handleRegister(event) {
    event.preventDefault();

    const registerBtn = document.getElementById('registerBtn');
    const errorDiv = document.getElementById('registerError');

    // Get form values
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Validate inputs
    if (!name || !email || !password) {
        showError(errorDiv, 'Please fill in all required fields.');
        return;
    }

    // Check password match
    if (password !== confirmPassword) {
        showError(errorDiv, 'Passwords do not match.');
        return;
    }

    // Check password length
    if (password.length < 6) {
        showError(errorDiv, 'Password must be at least 6 characters.');
        return;
    }

    // Show loading state
    registerBtn.disabled = true;
    registerBtn.textContent = 'Creating Account...';

    try {
        // Send POST request to register API
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, phone })
        });

        const data = await response.json();

        if (data.success) {
            // ✅ Registration successful!
            // Store token and user data (auto-login)
            localStorage.setItem('gym_token', data.data.token);
            localStorage.setItem('gym_user', JSON.stringify({
                _id: data.data._id,
                name: data.data.name,
                email: data.data.email,
                role: data.data.role
            }));

            showToast('Account created successfully! 🎉', 'success');

            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = '/dashboard.html';
            }, 800);
        } else {
            showError(errorDiv, data.message || 'Registration failed. Please try again.');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showError(errorDiv, 'Network error. Please check your connection.');
    } finally {
        registerBtn.disabled = false;
        registerBtn.textContent = 'Create Account';
    }
}

// ============================================
// PASSWORD STRENGTH CHECKER
// ============================================
// Updates the password strength bar and text in real-time.
function checkPasswordStrength(password) {
    const bar = document.getElementById('passwordStrengthBar');
    const text = document.getElementById('passwordStrengthText');
    if (!bar || !text) return;

    let strength = 0;

    // Check various criteria
    if (password.length >= 6) strength += 1;   // Minimum length
    if (password.length >= 10) strength += 1;  // Good length
    if (/[A-Z]/.test(password)) strength += 1; // Has uppercase
    if (/[0-9]/.test(password)) strength += 1; // Has numbers
    if (/[^A-Za-z0-9]/.test(password)) strength += 1; // Has special chars

    // Update the strength bar
    const widths = ['0%', '20%', '40%', '60%', '80%', '100%'];
    const colors = ['', '#ff5252', '#ff5252', '#ffab40', '#00e676', '#00e676'];
    const labels = [
        'Minimum 6 characters',
        'Very Weak',
        'Weak',
        'Fair',
        'Strong',
        'Very Strong 💪'
    ];

    bar.style.width = widths[strength];
    bar.style.background = colors[strength];
    text.textContent = labels[strength];
    text.style.color = colors[strength] || 'var(--text-tertiary)';
}

// ============================================
// SHOW ERROR HELPER
// ============================================
// Displays an error message in the specified error div.
function showError(errorDiv, message) {
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';

        // Auto-hide after 5 seconds
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    }
}

// ============================================
// REDIRECT IF ALREADY LOGGED IN
// ============================================
// If user visits login/register page while already logged in, redirect them.
document.addEventListener('DOMContentLoaded', () => {
    if (isLoggedIn()) {
        const user = getUser();
        if (user && user.role === 'admin') {
            window.location.href = '/admin/index.html';
        } else if (user) {
            window.location.href = '/dashboard.html';
        }
    }
});
