document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    if (!isLoggedIn() || JSON.parse(localStorage.getItem('user')).type !== 'wholesaler') {
        window.location.href = 'login.html';
        return;
    }

    loadUserInfo();
    loadDashboardStats();
    loadPurchases();
    initializeCharts();
    setupEventListeners();
    initializeSampleSuppliers();
});

function setupEventListeners() {
    // Purchase form handler
    const purchaseForm = document.getElementById('purchaseForm');
    if (purchaseForm) {
        purchaseForm.addEventListener('submit', handlePurchaseSubmit);
    }

    // Filters
    const statusFilter = document.getElementById('statusFilter');
    const dateFilter = document.getElementById('dateFilter');
    if (statusFilter && dateFilter) {
        statusFilter.addEventListener('change', filterPurchases);
        dateFilter.addEventListener('change', filterPurchases);
    }
}

function handlePurchaseSubmit(event) {
    event.preventDefault();
    
    try {
        // Get form data
        const form = event.target;
        const formData = new FormData(form);
        
        // Create purchase object
        const purchase = {
            id: 'PO-' + Date.now(),
            date: new Date().toISOString(),
            supplier: formData.get('supplier'),
            items: [],
            amount: 0
        };
        
        // Get all products
        const products = [];
        const names = formData.getAll('productName[]');
        const quantities = formData.getAll('quantity[]');
        const prices = formData.getAll('price[]');
        
        // Calculate total amount
        let totalAmount = 0;
        for (let i = 0; i < names.length; i++) {
            const amount = quantities[i] * prices[i];
            totalAmount += amount;
            
            products.push({
                name: names[i],
                quantity: quantities[i],
                price: prices[i],
                amount: amount
            });
        }
        
        purchase.items = products;
        purchase.amount = totalAmount;
        
        // Save purchase
        const purchases = JSON.parse(localStorage.getItem('purchases')) || [];
        purchases.push(purchase);
        localStorage.setItem('purchases', JSON.stringify(purchases));
        
        // Show success message
        alert('Purchase order created successfully!');
        
        // Refresh dashboard
        loadDashboardStats();
        
        // Close modal
        closeAddPurchaseModal();
        
    } catch (error) {
        alert('Error creating purchase: ' + error.message);
    }
}

function loadPurchases() {
    const user = JSON.parse(localStorage.getItem('user'));
    const purchases = JSON.parse(localStorage.getItem('purchases')) || [];
    const tbody = document.getElementById('purchasesTableBody');

    if (!tbody) return;

    const userPurchases = purchases.filter(p => p.wholesaler === user.fullName);

    tbody.innerHTML = userPurchases.map(purchase => `
        <tr>
            <td>${purchase.id}</td>
            <td>${formatDate(purchase.date)}</td>
            <td>${purchase.supplier}</td>
            <td>${formatItems(purchase.items)}</td>
            <td>₹${purchase.amount.toFixed(2)}</td>
            <td>
                <span class="status-badge ${purchase.status.toLowerCase()}">
                    ${purchase.status}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button onclick="viewPurchaseDetails('${purchase.id}')" class="action-btn view">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button onclick="updatePurchaseStatus('${purchase.id}')" 
                            class="action-btn ${purchase.status === 'Completed' ? 'disabled' : ''}">
                        <i class="fas fa-check"></i>
                    </button>
                    ${purchase.status === 'Pending' ? `
                        <button onclick="cancelPurchase('${purchase.id}')" class="action-btn delete">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : ''}
                </div>
            </td>
        </tr>
    `).join('');
}

function viewPurchaseDetails(purchaseId) {
    const purchases = JSON.parse(localStorage.getItem('purchases')) || [];
    const purchase = purchases.find(p => p.id === purchaseId);

    if (!purchase) return;

    // Create and show modal with purchase details
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content purchase-details">
            <span class="close-modal" onclick="this.parentElement.parentElement.remove()">&times;</span>
            <h2>Purchase Order Details</h2>
            
            <div class="purchase-info">
                <div class="info-group">
                    <label>Purchase ID:</label>
                    <span>${purchase.id}</span>
                </div>
                <div class="info-group">
                    <label>Order Date:</label>
                    <span>${formatDate(purchase.date)}</span>
                </div>
                <div class="info-group">
                    <label>Supplier:</label>
                    <span>${purchase.supplier}</span>
                </div>
                <div class="info-group">
                    <label>Status:</label>
                    <span class="status-badge ${purchase.status.toLowerCase()}">${purchase.status}</span>
                </div>
                <div class="info-group">
                    <label>Payment Status:</label>
                    <span class="status-badge ${purchase.paymentStatus.toLowerCase()}">${purchase.paymentStatus}</span>
                </div>
                <div class="info-group">
                    <label>Expected Delivery:</label>
                    <span>${formatDate(purchase.expectedDelivery)}</span>
                </div>
            </div>

            <div class="items-list">
                <h3>Ordered Items</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Item</th>
                            <th>Quantity</th>
                            <th>Price</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${purchase.items.map(item => `
                            <tr>
                                <td>${item.name}</td>
                                <td>${item.quantity} ${item.unit}</td>
                                <td>₹${item.price}</td>
                                <td>₹${(item.quantity * item.price).toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="3"><strong>Total Amount:</strong></td>
                            <td><strong>₹${purchase.amount.toFixed(2)}</strong></td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            <div class="modal-actions">
                <button onclick="generatePurchaseInvoice('${purchase.id}')" class="action-btn">
                    <i class="fas fa-file-invoice"></i> Generate Invoice
                </button>
                <button onclick="this.parentElement.parentElement.parentElement.remove()" class="cancel-btn">
                    Close
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

function updatePurchaseStatus(purchaseId) {
    const purchases = JSON.parse(localStorage.getItem('purchases')) || [];
    const index = purchases.findIndex(p => p.id === purchaseId);

    if (index === -1) return;

    const statusFlow = ['Pending', 'Processing', 'Shipped', 'Completed'];
    const currentStatus = purchases[index].status;
    const nextStatusIndex = statusFlow.indexOf(currentStatus) + 1;

    if (nextStatusIndex < statusFlow.length) {
        purchases[index].status = statusFlow[nextStatusIndex];
        localStorage.setItem('purchases', JSON.stringify(purchases));
        loadPurchases();
        showNotification(`Purchase status updated to ${statusFlow[nextStatusIndex]}`, 'success');
    }
}

function cancelPurchase(purchaseId) {
    if (confirm('Are you sure you want to cancel this purchase?')) {
        const purchases = JSON.parse(localStorage.getItem('purchases')) || [];
        const index = purchases.findIndex(p => p.id === purchaseId);

        if (index !== -1) {
            purchases[index].status = 'Cancelled';
            localStorage.setItem('purchases', JSON.stringify(purchases));
            loadPurchases();
            showNotification('Purchase has been cancelled', 'success');
        }
    }
}

// Helper functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function formatItems(items) {
    return items.map(item => `${item.name} (${item.quantity} ${item.unit})`).join(', ');
}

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

function loadAvailableProducts() {
    // Get all farmer products
    const allProducts = getAllFarmerProducts();
    const productsGrid = document.getElementById('productsGrid');

    if (!productsGrid) return;

    if (allProducts.length === 0) {
        productsGrid.innerHTML = `
            <div class="no-products">
                <i class="fas fa-box-open"></i>
                <p>No products available at the moment</p>
            </div>
        `;
        return;
    }

    productsGrid.innerHTML = allProducts.map(product => `
        <div class="product-card">
            <div class="product-image">
                <img src="${product.image}" alt="${product.name}">
                ${product.stock < 10 ? 
                    '<span class="badge low-stock">Low Stock</span>' : ''}
            </div>
            <div class="product-info">
                <h3>${product.name}</h3>
                <p class="seller">Seller: ${product.seller}</p>
                <p class="price">₹${product.price}</p>
                <p class="stock">Available: ${product.stock} units</p>
                <p class="category">${product.category}</p>
            </div>
            <div class="product-actions">
                <div class="quantity-controls">
                    <button onclick="decreaseQuantity('${product.id}')" class="quantity-btn">
                        <i class="fas fa-minus"></i>
                    </button>
                    <span id="quantity-${product.id}">1</span>
                    <button onclick="increaseQuantity('${product.id}')" class="quantity-btn">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
                <button onclick="addToCart('${product.id}')" class="add-to-cart-btn">
                    <i class="fas fa-cart-plus"></i> Add to Cart
                </button>
            </div>
        </div>
    `).join('');
}

function getAllFarmerProducts() {
    const users = JSON.parse(localStorage.getItem('users')) || [];
    let allProducts = [];

    users.forEach(user => {
        if (user.type === 'farmer') {
            const products = JSON.parse(localStorage.getItem(`products_${user.email}`)) || [];
            allProducts = [...allProducts, ...products.map(p => ({...p, supplier: user.fullName}))];
        }
    });

    return allProducts;
}

function decreaseQuantity(productId) {
    const quantityElement = document.getElementById(`quantity-${productId}`);
    let quantity = parseInt(quantityElement.textContent);
    if (quantity > 1) {
        quantityElement.textContent = quantity - 1;
    }
}

function increaseQuantity(productId) {
    const quantityElement = document.getElementById(`quantity-${productId}`);
    let quantity = parseInt(quantityElement.textContent);
    const product = findProduct(productId);
    if (product && quantity < product.stock) {
        quantityElement.textContent = quantity + 1;
    }
}

function findProduct(productId) {
    const allProducts = getAllFarmerProducts();
    return allProducts.find(p => p.id === productId);
}

function addToCart(productId) {
    if (!isLoggedIn()) {
        showNotification('Please login to add items to cart', 'error');
        return;
    }

    const product = findProduct(productId);
    const quantity = parseInt(document.getElementById(`quantity-${productId}`).textContent);

    if (product) {
        let cart = JSON.parse(localStorage.getItem('cart')) || [];
        const existingItem = cart.find(item => item.id === productId);

        if (existingItem) {
            existingItem.quantity = (existingItem.quantity || 1) + quantity;
        } else {
            cart.push({
                ...product,
                quantity: quantity
            });
        }

        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartCount();
        showNotification('Product added to cart!', 'success');
    }
}

function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const totalItems = cart.reduce((total, item) => total + (item.quantity || 1), 0);
    
    const cartCountElements = document.querySelectorAll('.cart-count');
    cartCountElements.forEach(element => {
        element.textContent = totalItems;
    });
}

function loadDashboardStats() {
    // Get current user and their purchases
    const user = JSON.parse(localStorage.getItem('user'));
    const allPurchases = JSON.parse(localStorage.getItem('purchases')) || [];
    
    // Filter purchases for current user
    const myPurchases = allPurchases.filter(purchase => purchase.wholesaler === user.fullName);
    
    // Calculate basic stats
    const totalPurchases = myPurchases.length;
    const totalAmount = myPurchases.reduce((sum, purchase) => sum + purchase.amount, 0);
    
    // Update the dashboard numbers
    document.getElementById('totalPurchases').textContent = totalPurchases;
    document.getElementById('totalSpent').textContent = `₹${totalAmount.toFixed(2)}`;
    
    // Load charts
    showPurchaseHistory(myPurchases);
    showTopSuppliers(myPurchases);
}

// Show purchase history in a simple chart
function showPurchaseHistory(purchases) {
    // Group purchases by month
    const monthlyPurchases = {};
    
    purchases.forEach(purchase => {
        const date = new Date(purchase.date);
        const month = date.toLocaleString('default', { month: 'short' });
        
        if (!monthlyPurchases[month]) {
            monthlyPurchases[month] = 0;
        }
        monthlyPurchases[month] += purchase.amount;
    });
    
    // Create chart
    const ctx = document.getElementById('purchaseChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(monthlyPurchases),
            datasets: [{
                label: 'Purchase Amount (₹)',
                data: Object.values(monthlyPurchases),
                backgroundColor: '#4CAF50',
                borderColor: '#45a049',
                borderWidth: 1
            }]
        },
        options: {
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Amount (₹)'
                    }
                }
            }
        }
    });
}

// Show top suppliers in a simple chart
function showTopSuppliers(purchases) {
    // Count purchases by supplier
    const supplierTotals = {};
    
    purchases.forEach(purchase => {
        if (!supplierTotals[purchase.supplier]) {
            supplierTotals[purchase.supplier] = 0;
        }
        supplierTotals[purchase.supplier] += purchase.amount;
    });
    
    // Sort suppliers by total amount
    const sortedSuppliers = Object.entries(supplierTotals)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5); // Get top 5
    
    // Create chart
    const ctx = document.getElementById('suppliersChart').getContext('2d');
    new Chart(ctx, {
        type: 'pie',
        data: {
            labels: sortedSuppliers.map(s => s[0]),
            datasets: [{
                data: sortedSuppliers.map(s => s[1]),
                backgroundColor: [
                    '#4CAF50',
                    '#2196F3',
                    '#FFC107',
                    '#E91E63',
                    '#9C27B0'
                ]
            }]
        },
        options: {
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function filterPurchases() {
    // Implementation of filterPurchases function
}

function closeAddPurchaseModal() {
    // Implementation of closeAddPurchaseModal function
}

function generatePurchaseInvoice(purchaseId) {
    // Implementation of generatePurchaseInvoice function
}

function updateInventory(items) {
    // Implementation of updateInventory function
}

function showAddPurchaseModal() {
    // First check if modal already exists and remove it
    const existingModal = document.querySelector('.modal');
    if (existingModal) {
        existingModal.remove();
    }

    // Create modal container with scroll wrapper
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'block';
    modal.innerHTML = `
        <div class="modal-content large-modal">
            <div class="modal-header sticky-header">
                <h2><i class="fas fa-shopping-cart"></i> Create New Purchase Order</h2>
                <span class="close-modal" onclick="closeAddPurchaseModal()">&times;</span>
            </div>
            
            <div class="modal-scroll-wrapper">
                <form id="purchaseForm" class="purchase-form">
                    <div class="form-grid">
                        <div class="form-group">
                            <label><i class="fas fa-user"></i> Select Supplier</label>
                            <select name="supplier" required class="styled-select" onchange="loadSupplierProducts(this.value)">
                                <option value="">Choose a supplier</option>
                                ${loadSupplierOptions()}
                            </select>
                        </div>

                        <div class="form-group">
                            <label><i class="fas fa-calendar"></i> Expected Delivery Date</label>
                            <input type="date" name="deliveryDate" required 
                                   min="${new Date().toISOString().split('T')[0]}"
                                   class="styled-input">
                        </div>

                        <div class="form-group">
                            <label><i class="fas fa-money-bill"></i> Payment Terms</label>
                            <select name="paymentTerms" required class="styled-select">
                                <option value="immediate">Immediate Payment</option>
                                <option value="15days">Net 15 Days</option>
                                <option value="30days">Net 30 Days</option>
                                <option value="45days">Net 45 Days</option>
                            </select>
                        </div>
                    </div>

                    <div class="product-section">
                        <div class="section-header sticky-header">
                            <h3><i class="fas fa-box"></i> Products</h3>
                            <div class="header-actions">
                                <button type="button" class="secondary-btn" onclick="clearAllProducts()">
                                    <i class="fas fa-trash"></i> Clear All
                                </button>
                                <button type="button" class="add-product-btn" onclick="addProductField()">
                                    <i class="fas fa-plus"></i> Add Product
                                </button>
                            </div>
                        </div>

                        <div class="product-list" id="productList">
                            <!-- Products will be added here -->
                        </div>
                    </div>

                    <div class="summary-section sticky-footer">
                        <div class="form-group notes-group">
                            <label><i class="fas fa-sticky-note"></i> Additional Notes</label>
                            <textarea name="notes" rows="3" class="styled-textarea"
                                    placeholder="Enter any additional information or special instructions..."></textarea>
                        </div>

                        <div class="total-amount">
                            <div class="amount-row">
                                <span>Subtotal:</span>
                                <span>₹<span id="subtotalAmount">0.00</span></span>
                            </div>
                            <div class="amount-row">
                                <span>Tax (18%):</span>
                                <span>₹<span id="taxAmount">0.00</span></span>
                            </div>
                            <div class="amount-row">
                                <span>Shipping:</span>
                                <span>₹<span id="shippingAmount">0.00</span></span>
                            </div>
                            <div class="amount-row total">
                                <span>Total Amount:</span>
                                <span>₹<span id="totalAmount">0.00</span></span>
                            </div>
                        </div>
                    </div>

                    <div class="form-actions">
                        <button type="button" class="cancel-btn" onclick="closeAddPurchaseModal()">
                            <i class="fas fa-times"></i> Cancel
                        </button>
                        <button type="submit" class="submit-btn">
                            <i class="fas fa-check"></i> Create Purchase Order
                        </button>
                    </div>
                </form>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    setupPurchaseFormHandlers();
    addInitialProductField();
}

function addInitialProductField() {
    const productList = document.getElementById('productList');
    if (productList && productList.children.length === 0) {
        addProductField();
    }
}

function addProductField() {
    const productList = document.getElementById('productList');
    const newProduct = document.createElement('div');
    newProduct.className = 'product-item';
    newProduct.innerHTML = `
        <div class="product-grid">
            <div class="form-group">
                <label>Product Name</label>
                <select name="productName[]" required onchange="updateProductDetails(this)" class="styled-select">
                    <option value="">Select Product</option>
                    ${loadProductOptions()}
                </select>
            </div>
            <div class="form-group">
                <label>Available Stock</label>
                <div class="stock-display-wrapper">
                    <input type="text" class="stock-display styled-input" readonly>
                    <span class="stock-indicator"></span>
                </div>
            </div>
            <div class="form-group">
                <label>Quantity</label>
                <div class="quantity-control">
                    <button type="button" class="qty-btn" onclick="adjustQuantity(this, -1)">-</button>
                    <input type="number" name="quantity[]" min="1" required 
                           onchange="validateQuantity(this)" class="styled-input">
                    <button type="button" class="qty-btn" onclick="adjustQuantity(this, 1)">+</button>
                </div>
            </div>
            <div class="form-group">
                <label>Unit</label>
                <select name="unit[]" required class="styled-select">
                    <option value="kg">Kg</option>
                    <option value="pieces">Pieces</option>
                    <option value="boxes">Boxes</option>
                    <option value="tons">Tons</option>
                    <option value="bags">Bags</option>
                </select>
            </div>
            <div class="form-group">
                <label>Price per unit (₹)</label>
                <input type="number" name="price[]" min="0" step="0.01" required 
                       onchange="updateTotalAmount()" class="styled-input">
            </div>
            <div class="form-group">
                <label>Subtotal (₹)</label>
                <input type="text" class="subtotal styled-input" readonly>
            </div>
            <button type="button" class="remove-product-btn" onclick="removeProductField(this)">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;

    productList.appendChild(newProduct);
    updateTotalAmount();

    // Scroll to the new product
    newProduct.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function loadSupplierOptions() {
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const farmers = users.filter(user => user.type === 'farmer');
    
    if (farmers.length === 0) {
        return `<option value="">No suppliers available</option>`;
    }
    
    return farmers.map(farmer => `
        <option value="${farmer.email}">
            ${farmer.fullName} - ${farmer.address}
        </option>
    `).join('');
}

function loadProductOptions() {
    // Get all products from farmers
    const allProducts = getAllFarmerProducts();
    
    return allProducts.map(product => 
        `<option value="${product.name}" data-price="${product.price}">${product.name}</option>`
    ).join('');
}

function loadSupplierProducts(supplierEmail) {
    if (!supplierEmail) return;

    const products = JSON.parse(localStorage.getItem(`products_${supplierEmail}`)) || [];
    const productSelects = document.getElementsByName('productName[]');
    
    const options = products.map(product => `
        <option value="${product.id}" 
                data-price="${product.price}" 
                data-stock="${product.stock}"
                data-unit="${product.unit}">
            ${product.name} (₹${product.price}/${product.unit} - Stock: ${product.stock} ${product.unit})
        </option>
    `).join('');

    const defaultOption = '<option value="">Select Product</option>';
    
    productSelects.forEach(select => {
        select.innerHTML = defaultOption + options;
        
        // Reset related fields
        const productItem = select.closest('.product-item');
        if (productItem) {
            resetProductFields(productItem);
        }
    });
}

function resetProductFields(productItem) {
    const stockDisplay = productItem.querySelector('.stock-display');
    const priceInput = productItem.querySelector('input[name="price[]"]');
    const quantityInput = productItem.querySelector('input[name="quantity[]"]');
    const unitSelect = productItem.querySelector('select[name="unit[]"]');
    
    stockDisplay.value = '';
    priceInput.value = '';
    quantityInput.value = '';
    updateStockIndicator(stockDisplay, 0);
}

function updateProductDetails(selectElement) {
    const productItem = selectElement.closest('.product-item');
    const selectedOption = selectElement.options[selectElement.selectedIndex];
    
    if (!productItem || !selectedOption.value) return;

    const priceInput = productItem.querySelector('input[name="price[]"]');
    const stockDisplay = productItem.querySelector('.stock-display');
    const quantityInput = productItem.querySelector('input[name="quantity[]"]');
    const unitSelect = productItem.querySelector('select[name="unit[]"]');

    const stock = parseInt(selectedOption.dataset.stock);
    const price = parseFloat(selectedOption.dataset.price);
    const unit = selectedOption.dataset.unit;

    // Update fields
    priceInput.value = price.toFixed(2);
    stockDisplay.value = `${stock} ${unit}`;
    quantityInput.value = '1';
    quantityInput.max = stock;
    unitSelect.value = unit;

    // Update stock indicator
    updateStockIndicator(stockDisplay, stock);
    updateTotalAmount();
}

function updateStockIndicator(stockDisplay, stock) {
    const indicator = stockDisplay.nextElementSibling;
    
    if (stock === 0) {
        indicator.className = 'stock-indicator stock-out';
        indicator.title = 'Out of Stock';
    } else if (stock <= 10) {
        indicator.className = 'stock-indicator stock-low';
        indicator.title = 'Low Stock';
    } else if (stock <= 50) {
        indicator.className = 'stock-indicator stock-medium';
        indicator.title = 'Medium Stock';
    } else {
        indicator.className = 'stock-indicator stock-high';
        indicator.title = 'High Stock';
    }
}

function validateQuantity(input) {
    const max = parseInt(input.max);
    const value = parseInt(input.value);

    if (value > max) {
        input.value = max;
        showNotification('Quantity cannot exceed available stock', 'warning');
    } else if (value < 1) {
        input.value = 1;
        showNotification('Quantity must be at least 1', 'warning');
    }

    updateTotalAmount();
}

function adjustQuantity(button, change) {
    const input = button.parentElement.querySelector('input[name="quantity[]"]');
    const currentValue = parseInt(input.value) || 0;
    const max = parseInt(input.max);
    const newValue = currentValue + change;

    if (newValue >= 1 && newValue <= max) {
        input.value = newValue;
        updateTotalAmount();
    } else if (newValue > max) {
        showNotification('Cannot exceed available stock', 'warning');
    }
}

function clearAllProducts() {
    if (confirm('Are you sure you want to clear all products?')) {
        const productList = document.getElementById('productList');
        productList.innerHTML = '';
        addProductField(); // Add one empty product field
        updateTotalAmount();
    }
}

function updateTotalAmount() {
    let subtotal = 0;
    const quantities = document.getElementsByName('quantity[]');
    const prices = document.getElementsByName('price[]');
    const subtotalInputs = document.querySelectorAll('.subtotal');

    for (let i = 0; i < quantities.length; i++) {
        const quantity = parseFloat(quantities[i].value) || 0;
        const price = parseFloat(prices[i].value) || 0;
        const itemSubtotal = quantity * price;
        subtotal += itemSubtotal;
        
        if (subtotalInputs[i]) {
            subtotalInputs[i].value = itemSubtotal.toFixed(2);
        }
    }

    const tax = subtotal * 0.18;
    const shipping = subtotal > 5000 ? 0 : 200; // Free shipping over ₹5000
    const total = subtotal + tax + shipping;

    document.getElementById('subtotalAmount').textContent = subtotal.toFixed(2);
    document.getElementById('taxAmount').textContent = tax.toFixed(2);
    document.getElementById('shippingAmount').textContent = shipping.toFixed(2);
    document.getElementById('totalAmount').textContent = total.toFixed(2);
}

function setupPurchaseFormHandlers() {
    const form = document.getElementById('purchaseForm');
    if (form) {
        const inputs = form.querySelectorAll('input[type="number"]');
        inputs.forEach(input => {
            input.addEventListener('input', updateTotalAmount);
        });
        form.addEventListener('submit', handlePurchaseSubmit);
    }
}

// Add this function to initialize sample suppliers if none exist
function initializeSampleSuppliers() {
    const users = JSON.parse(localStorage.getItem('users')) || [];
    
    // Check if we already have farmers
    const existingFarmers = users.filter(user => user.type === 'farmer');
    if (existingFarmers.length >= 4) return;

    // Sample farmer data
    const sampleFarmers = [
        {
            email: 'rajesh.farmer@gmail.com',
            fullName: 'Rajesh Kumar',
            type: 'farmer',
            phone: '+91 98765 43210',
            address: 'Village Patna, Bihar',
            products: [
                { id: 'p1', name: 'Rice', price: 45, stock: 1000, unit: 'kg' },
                { id: 'p2', name: 'Wheat', price: 30, stock: 1500, unit: 'kg' },
                { id: 'p3', name: 'Corn', price: 25, stock: 800, unit: 'kg' }
            ]
        },
        {
            email: 'amit.farms@gmail.com',
            fullName: 'Amit Singh',
            type: 'farmer',
            phone: '+91 87654 32109',
            address: 'Village Varanasi, UP',
            products: [
                { id: 'p4', name: 'Potatoes', price: 20, stock: 2000, unit: 'kg' },
                { id: 'p5', name: 'Onions', price: 35, stock: 1200, unit: 'kg' },
                { id: 'p6', name: 'Tomatoes', price: 40, stock: 600, unit: 'kg' }
            ]
        },
        {
            email: 'priya.organic@gmail.com',
            fullName: 'Priya Sharma',
            type: 'farmer',
            phone: '+91 76543 21098',
            address: 'Village Pune, Maharashtra',
            products: [
                { id: 'p7', name: 'Organic Rice', price: 60, stock: 500, unit: 'kg' },
                { id: 'p8', name: 'Organic Pulses', price: 120, stock: 300, unit: 'kg' },
                { id: 'p9', name: 'Organic Vegetables', price: 80, stock: 400, unit: 'kg' }
            ]
        },
        {
            email: 'suresh.farms@gmail.com',
            fullName: 'Suresh Patel',
            type: 'farmer',
            phone: '+91 65432 10987',
            address: 'Village Ahmedabad, Gujarat',
            products: [
                { id: 'p10', name: 'Groundnuts', price: 100, stock: 800, unit: 'kg' },
                { id: 'p11', name: 'Cotton', price: 150, stock: 1000, unit: 'kg' },
                { id: 'p12', name: 'Spices', price: 200, stock: 200, unit: 'kg' }
            ]
        }
    ];

    // Add sample farmers to users array
    sampleFarmers.forEach(farmer => {
        if (!users.some(user => user.email === farmer.email)) {
            users.push(farmer);
            // Store farmer's products separately
            localStorage.setItem(`products_${farmer.email}`, JSON.stringify(farmer.products));
        }
    });

    // Save updated users array
    localStorage.setItem('users', JSON.stringify(users));
} 