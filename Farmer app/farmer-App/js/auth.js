// Sample user data (In a real application, this would be in a database)
const sampleUsers = [
    {
        email: 'happy123@gmail.com',
        password: 'farmer123',
        fullName: 'Happy',
        type: 'farmer'
    },
    {
        email: 'wholesaler@gmail.com',
        password: 'wholesaler123',
        fullName: 'Dilkhush Kumar',
        type: 'wholesaler'
    },
    {
        email: 'consumer@gmail.com',
        password: 'consumer123',
        fullName: 'Rohit Kumar',
        type: 'consumer'
    }
];

// Check if user is logged in
function isLoggedIn() {
    return localStorage.getItem('user') !== null;
}

// Handle login form submission
async function handleLogin(event) {
    event.preventDefault();
    
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const userTypeInput = document.getElementById('userType');
    const rememberInput = document.getElementById('remember');
    const errorElement = document.getElementById('loginError');
    const button = event.target.querySelector('button');
    const buttonText = button.querySelector('.button-text');

    // Check if all elements exist
    if (!emailInput || !passwordInput || !userTypeInput || !errorElement) {
        console.error('Required form elements not found');
        return;
    }

    const email = emailInput.value;
    const password = passwordInput.value;
    const userType = userTypeInput.value;
    const rememberMe = rememberInput ? rememberInput.checked : false;
    
    try {
        // Validate user type selection
        if (!userType) {
            throw new Error('Please select your user type');
        }

        // Show loading state
        if (button && buttonText) {
            button.disabled = true;
            buttonText.textContent = 'Logging in...';
            button.classList.add('loading');
        }
        errorElement.textContent = '';

        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Find user (In a real app, this would be an API call)
        const user = sampleUsers.find(u => 
            u.email === email && 
            u.password === password && 
            u.type === userType
        );

        if (user) {
            // Create session
            const session = {
                email: user.email,
                fullName: user.fullName,
                type: user.type,
                timestamp: new Date().getTime()
            };

            // Store in localStorage
            localStorage.setItem('user', JSON.stringify(session));
            
            // Store remember me preference
            if (rememberMe) {
                localStorage.setItem('rememberMe', 'true');
            }

            // Redirect based on user type
            switch(user.type) {
                case 'farmer':
                    window.location.href = 'farmer-dashboard.html';
                    break;
                case 'wholesaler':
                    window.location.href = 'wholesaler-dashboard.html';
                    break;
                case 'consumer':
                    window.location.href = '../index.html';
                    break;
                default:
                    window.location.href = '../index.html';
            }
        } else {
            throw new Error('Invalid email, password, or user type');
        }
    } catch (error) {
        if (errorElement) {
            errorElement.textContent = error.message;
        }
        if (button && buttonText) {
            button.disabled = false;
            buttonText.textContent = 'Login';
            button.classList.remove('loading');
        }
    }
}

// Handle registration form submission
async function handleRegister(event) {
    event.preventDefault();
    
    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const userType = document.getElementById('userType').value;
    const errorElement = document.getElementById('registerError');
    const button = event.target.querySelector('button');
    
    try {
        // Show loading state
        button.disabled = true;
        button.textContent = 'Creating Account...';
        errorElement.textContent = '';

        // Validate inputs
        if (!fullName || !email || !password || !userType) {
            throw new Error('All fields are required');
        }

        // Check if email already exists
        if (sampleUsers.some(user => user.email === email)) {
            throw new Error('Email already registered');
        }

        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Create new user (In a real app, this would be an API call)
        const newUser = {
            email,
            password,
            fullName,
            type: userType
        };

        // Add to sample users (In a real app, this would be saved to a database)
        sampleUsers.push(newUser);

        // Create session
        const session = {
            email: newUser.email,
            fullName: newUser.fullName,
            type: newUser.type,
            timestamp: new Date().getTime()
        };

        // Store in localStorage
        localStorage.setItem('user', JSON.stringify(session));

        // Redirect based on user type
        switch(userType) {
            case 'farmer':
                window.location.href = 'farmer-dashboard.html';
                break;
            case 'wholesaler':
                window.location.href = 'wholesaler-dashboard.html';
                break;
            default:
                window.location.href = '../index.html';
        }
    } catch (error) {
        errorElement.textContent = error.message;
        button.disabled = false;
        button.textContent = 'Register';
    }
}

// Handle logout
function logout() {
    localStorage.removeItem('user');
    localStorage.removeItem('rememberMe');
    window.location.href = '../index.html';
}

// Update navigation based on login status
function updateNavigation() {
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    
    if (isLoggedIn() && loginBtn && registerBtn) {
        const user = JSON.parse(localStorage.getItem('user'));
        loginBtn.innerHTML = `<i class="fas fa-user"></i> ${user.fullName}`;
        loginBtn.href = '#';
        loginBtn.onclick = logout;
        registerBtn.style.display = 'none';
    }
}

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is already logged in
    if (isLoggedIn()) {
        const user = JSON.parse(localStorage.getItem('user'));
        const currentPage = window.location.pathname;
        
        // Redirect if on login/register page
        if (currentPage.includes('login.html') || currentPage.includes('register.html')) {
            switch(user.type) {
                case 'farmer':
                    window.location.href = 'farmer-dashboard.html';
                    break;
                case 'wholesaler':
                    window.location.href = 'wholesaler-dashboard.html';
                    break;
                default:
                    window.location.href = '../index.html';
            }
        }
    }

    // Setup user type selector
    const typeOptions = document.querySelectorAll('.type-option');
    const userTypeInput = document.getElementById('userType');

    if (typeOptions.length > 0 && userTypeInput) {
        typeOptions.forEach(option => {
            option.addEventListener('click', () => {
                // Remove active class from all options
                typeOptions.forEach(opt => opt.classList.remove('active'));
                // Add active class to selected option
                option.classList.add('active');
                // Update hidden input
                userTypeInput.value = option.dataset.type;
            });
        });
    }

    // Setup password toggle
    const togglePassword = document.querySelector('.toggle-password');
    const passwordInput = document.getElementById('password');

    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', () => {
            const type = passwordInput.type === 'password' ? 'text' : 'password';
            passwordInput.type = type;
            togglePassword.querySelector('i').className = 
                `fas fa-${type === 'password' ? 'eye' : 'eye-slash'}`;
        });
    }

    // Add form submit handler
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Update navigation
    updateNavigation();
}); 