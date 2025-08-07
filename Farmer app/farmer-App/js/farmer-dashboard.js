document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    if (!isLoggedIn() || JSON.parse(localStorage.getItem('user')).type !== 'farmer') {
        window.location.href = 'login.html';
        return;
    }

    loadUserInfo();
    loadDashboardStats();
    loadRecentOrders();
    loadProducts();
    initializeCharts();

    // Add event listener for add product form
    const addProductForm = document.getElementById('addProductForm');
    if (addProductForm) {
        addProductForm.addEventListener('submit', handleAddProduct);
    }
});

function loadUserInfo() {
    const user = JSON.parse(localStorage.getItem('user'));
    document.querySelector('.user-name').textContent = user.fullName;
}

function loadDashboardStats() {
    const farmerProducts = getFarmerProducts();
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    const user = JSON.parse(localStorage.getItem('user'));
    const farmerOrders = orders.filter(order => order.seller === user.fullName);

    const stats = {
        totalProducts: farmerProducts.length,
        activeOrders: farmerOrders.filter(order => order.status === 'Pending').length,
        totalEarnings: farmerOrders.reduce((sum, order) => sum + order.amount, 0),
        totalCustomers: new Set(farmerOrders.map(order => order.customerName)).size
    };

    updateStatCards(stats);
    updateProgressBars(stats);
}

function updateStatCards(stats) {
    document.querySelector('.stats-card:nth-child(1) p').textContent = stats.totalProducts;
    document.querySelector('.stats-card:nth-child(2) p').textContent = stats.activeOrders;
    document.querySelector('.stats-card:nth-child(3) p').textContent = `₹${stats.totalEarnings.toLocaleString()}`;
    document.querySelector('.stats-card:nth-child(4) p').textContent = stats.totalCustomers;
}

function updateProgressBars(stats) {
    const progressBars = document.querySelectorAll('.progress-bar');
    progressBars.forEach(bar => {
        const value = parseInt(bar.getAttribute('data-value'));
        bar.style.width = `${value}%`;
    });
}

function initializeCharts() {
    // Sales Chart - Smaller size
    const salesCtx = document.getElementById('salesChart').getContext('2d');
    new Chart(salesCtx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'Sales',
                data: [65, 59, 80, 81, 56, 55],
                borderColor: '#4CAF50',
                tension: 0.1,
                fill: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });

    // Products Chart - Smaller size
    const productsCtx = document.getElementById('productsChart').getContext('2d');
    new Chart(productsCtx, {
        type: 'doughnut',
        data: {
            labels: ['Vegetables', 'Fruits', 'Grains'],
            datasets: [{
                data: [30, 40, 30],
                backgroundColor: ['#4CAF50', '#2196F3', '#FFC107']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        boxWidth: 12
                    }
                }
            }
        }
    });
}

function loadRecentOrders() {
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    const user = JSON.parse(localStorage.getItem('user'));
    const farmerOrders = orders.filter(order => order.seller === user.fullName);
    
    const ordersTable = document.getElementById('recentOrdersTable');
    if (ordersTable) {
        ordersTable.innerHTML = farmerOrders.map(order => `
            <tr>
                <td>#${order.id}</td>
                <td>${order.customerName}</td>
                <td>${order.productName}</td>
                <td>₹${order.amount}</td>
                <td>
                    <span class="status-badge ${order.status.toLowerCase()}">
                        ${order.status}
                    </span>
                </td>
                <td>
                    <button onclick="updateOrderStatus(${order.id})" class="action-btn">
                        Update Status
                    </button>
                </td>
            </tr>
        `).join('') || '<tr><td colspan="6">No orders yet.</td></tr>';
    }
}

// Get farmer's products from localStorage or initialize empty array
function getFarmerProducts() {
    const user = JSON.parse(localStorage.getItem('user'));
    const farmerProducts = JSON.parse(localStorage.getItem(`products_${user.email}`)) || [];
    return farmerProducts;
}

// Handle adding new product
async function handleAddProduct(event) {
    event.preventDefault();
    
    const productName = document.getElementById('productName').value;
    const productCategory = document.getElementById('productCategory').value;
    const productPrice = parseFloat(document.getElementById('productPrice').value);
    const productStock = parseInt(document.getElementById('productStock').value);
    const productImage = document.getElementById('productImage').files[0];

    try {
        // Create product object
        const newProduct = {
            id: Date.now(), // Use timestamp as temporary ID
            name: productName,
            category: productCategory,
            price: productPrice,
            stock: productStock,
            image: productImage ? await getImageDataUrl(productImage) : '../images/default-product.png',
            seller: JSON.parse(localStorage.getItem('user')).fullName,
            sales: 0,
            rating: 0
        };

        // Add to farmer's products
        const farmerProducts = getFarmerProducts();
        farmerProducts.push(newProduct);
        
        // Save to localStorage
        const user = JSON.parse(localStorage.getItem('user'));
        localStorage.setItem(`products_${user.email}`, JSON.stringify(farmerProducts));

        // Update dashboard
        loadProducts();
        loadDashboardStats();
        closeAddProductModal();
        
        // Show success message
        showNotification('Product added successfully!', 'success');
    } catch (error) {
        showNotification('Error adding product. Please try again.', 'error');
    }
}

// Convert image file to data URL
function getImageDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Load farmer's products
function loadProducts() {
    const farmerProducts = getFarmerProducts();
    const productsGrid = document.getElementById('productsGrid');
    
    if (productsGrid) {
        productsGrid.innerHTML = farmerProducts.map(product => `
            <div class="product-card">
                <div class="product-image">
                    <img src="${product.image}" alt="${product.name}">
                    <div class="product-badges">
                        ${product.stock < 20 ? '<span class="badge low-stock">Low Stock</span>' : ''}
                        ${product.sales > 100 ? '<span class="badge best-seller">Best Seller</span>' : ''}
                    </div>
                </div>
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <div class="product-stats">
                        <span class="price">₹${product.price}</span>
                        <span class="stock">Stock: ${product.stock}</span>
                        <span class="rating">
                            ${'⭐'.repeat(Math.floor(product.rating || 0))}
                            <span class="rating-number">(${product.rating || 0})</span>
                        </span>
                    </div>
                    <div class="product-actions">
                        <button onclick="editProduct(${product.id})" class="edit-btn">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button onclick="deleteProduct(${product.id})" class="delete-btn">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            </div>
        `).join('') || '<p class="no-products">No products added yet.</p>';
    }
}

// Modal functions
function showAddProductModal() {
    document.getElementById('addProductModal').style.display = 'block';
}

function closeAddProductModal() {
    document.getElementById('addProductModal').style.display = 'none';
}

// Form submission
document.getElementById('addProductForm').addEventListener('submit', (e) => {
    e.preventDefault();
    // Handle form submission
    closeAddProductModal();
    // Reload products
    loadProducts();
});

// Show notification
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        ${message}
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Edit product
function editProduct(productId) {
    const farmerProducts = getFarmerProducts();
    const product = farmerProducts.find(p => p.id === productId);
    
    if (product) {
        // Populate modal with product data
        document.getElementById('productName').value = product.name;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productPrice').value = product.price;
        document.getElementById('productStock').value = product.stock;
        
        // Show modal
        const modal = document.getElementById('addProductModal');
        modal.style.display = 'block';
        
        // Update form submission handler
        const form = document.getElementById('addProductForm');
        form.onsubmit = (e) => handleEditProduct(e, productId);
    }
}

// Delete product
function deleteProduct(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        const farmerProducts = getFarmerProducts();
        const updatedProducts = farmerProducts.filter(p => p.id !== productId);
        
        const user = JSON.parse(localStorage.getItem('user'));
        localStorage.setItem(`products_${user.email}`, JSON.stringify(updatedProducts));
        
        loadProducts();
        loadDashboardStats();
        showNotification('Product deleted successfully!', 'success');
    }
}

// Update order status
function updateOrderStatus(orderId) {
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    const orderIndex = orders.findIndex(order => order.id === orderId);
    
    if (orderIndex !== -1) {
        const statusOptions = ['Pending', 'Processing', 'Shipped', 'Delivered'];
        const currentStatus = orders[orderIndex].status;
        const currentIndex = statusOptions.indexOf(currentStatus);
        const nextStatus = statusOptions[(currentIndex + 1) % statusOptions.length];
        
        orders[orderIndex].status = nextStatus;
        localStorage.setItem('orders', JSON.stringify(orders));
        
        loadRecentOrders();
        showNotification(`Order status updated to ${nextStatus}`, 'success');
    }
}