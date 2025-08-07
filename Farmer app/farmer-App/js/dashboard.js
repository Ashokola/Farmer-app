// Wait for the page to fully load before running any code
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    checkUserAuth();
    
    // Load all dashboard data
    loadDashboardData();
    
    // Setup event listeners
    setupEventListeners();
});

// Check if user is authenticated
function checkUserAuth() {
    // Get user data from localStorage
    const user = JSON.parse(localStorage.getItem('user'));
    
    // If no user is logged in, redirect to login page
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    
    // Update user information in the sidebar
    updateUserInfo(user);
}

// Update user information in the sidebar
function updateUserInfo(user) {
    // Get elements
    const userName = document.getElementById('userName');
    const userRole = document.getElementById('userRole');
    const userAvatar = document.getElementById('userAvatar');
    
    // Update elements with user data
    if (userName) userName.textContent = user.fullName;
    if (userRole) userRole.textContent = user.type;
    if (userAvatar && user.avatar) userAvatar.src = user.avatar;
}

// Load all dashboard data
function loadDashboardData() {
    // Load statistics
    loadStats();
    
    // Load charts
    loadSalesChart();
    loadProductsChart();
    
    // Load recent activities
    loadRecentActivities();
}

// Load dashboard statistics
function loadStats() {
    // Get user data
    const user = JSON.parse(localStorage.getItem('user'));
    
    // Get all orders
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    const userOrders = orders.filter(order => 
        user.type === 'farmer' ? order.farmerId === user.id : order.wholesalerId === user.id
    );
    
    // Calculate statistics
    const stats = {
        totalOrders: userOrders.length,
        revenue: calculateTotalRevenue(userOrders),
        products: calculateTotalProducts(user),
        customers: calculateTotalCustomers(userOrders)
    };
    
    // Update statistics in the UI
    updateStatsUI(stats);
}

// Calculate total revenue from orders
function calculateTotalRevenue(orders) {
    return orders.reduce((total, order) => total + order.totalAmount, 0);
}

// Calculate total products for the user
function calculateTotalProducts(user) {
    const products = JSON.parse(localStorage.getItem(`products_${user.email}`)) || [];
    return products.length;
}

// Calculate total unique customers
function calculateTotalCustomers(orders) {
    const uniqueCustomers = new Set(orders.map(order => 
        order.customerId || order.wholesalerId || order.farmerId
    ));
    return uniqueCustomers.size;
}

// Update statistics in the UI
function updateStatsUI(stats) {
    // Update each statistic element
    document.getElementById('totalOrders').textContent = stats.totalOrders;
    document.getElementById('totalRevenue').textContent = `₹${stats.revenue.toFixed(2)}`;
    document.getElementById('totalProducts').textContent = stats.products;
    document.getElementById('totalCustomers').textContent = stats.customers;
}

// Load sales chart
function loadSalesChart() {
    const ctx = document.getElementById('salesChart').getContext('2d');
    
    // Get sales data for the last 6 months
    const salesData = getLastSixMonthsSales();
    
    // Create the chart
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: salesData.labels,
            datasets: [{
                label: 'Sales',
                data: salesData.values,
                borderColor: '#4CAF50',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

// Get sales data for the last 6 months
function getLastSixMonthsSales() {
    const months = [];
    const values = [];
    
    // Get current date
    const currentDate = new Date();
    
    // Loop through last 6 months
    for (let i = 5; i >= 0; i--) {
        const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
        months.push(date.toLocaleString('default', { month: 'short' }));
        values.push(calculateMonthSales(date));
    }
    
    return { labels: months, values: values };
}

// Calculate sales for a specific month
function calculateMonthSales(date) {
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    
    return orders
        .filter(order => {
            const orderDate = new Date(order.date);
            return orderDate.getMonth() === date.getMonth() && 
                   orderDate.getFullYear() === date.getFullYear();
        })
        .reduce((total, order) => total + order.totalAmount, 0);
}

// Setup event listeners
function setupEventListeners() {
    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    // Navigation menu
    const navLinks = document.querySelectorAll('.nav-menu a');
    navLinks.forEach(link => {
        link.addEventListener('click', handleNavigation);
    });
}

// Handle logout
function handleLogout() {
    // Clear user data
    localStorage.removeItem('user');
    
    // Redirect to login page
    window.location.href = 'login.html';
}

// Handle navigation
function handleNavigation(event) {
    event.preventDefault();
    
    // Remove active class from all links
    document.querySelectorAll('.nav-menu li').forEach(item => {
        item.classList.remove('active');
    });
    
    // Add active class to clicked link's parent
    event.target.parentElement.classList.add('active');
    
    // Get the section id from the href
    const sectionId = event.target.getAttribute('href').substring(1);
    
    // Show the selected section
    showSection(sectionId);
}

// Show selected section
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Show selected section
    const selectedSection = document.getElementById(sectionId);
    if (selectedSection) {
        selectedSection.style.display = 'block';
    }
} 