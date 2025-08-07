// Sample product data (In a real application, this would come from a backend)
const products = [
    {
        id: 1,
        name: "Fresh Tomatoes",
        price: Rs40,
        seller: "Ram Singh",
        type: "vegetable",
        image: "images/tomato.png"
    },
    {
        id: 2,
        name: "Fresh Onion",
        price: Rs40,
        seller: "Ram Singh",
        type: "vegetable",
        image: "images/onion.jpeg"
    },
    {
        id: 3,
        name: "Fresh Potato",
        price: Rs20,
        seller: "Ram Singh",
        type: "vegetable",
        image: "images/tomato.png"
    },
    {
        id: 4,
        name: "Fresh Carot",
        price: Rs35,
        seller: "Ram Singh",
        type: "vegetable",
        image: "images/carot.jpeg"
    },
    {
        id: 5,
        name: "Fresh Cucumber",
        price: Rs30,
        seller: "Ram Singh",
        type: "vegetable",
        image: "images/cucumber.jpge"
    },
    // Add more products...
];

// Function to display products
function displayProducts(products) {
    const productGrid = document.getElementById('productGrid');
    productGrid.innerHTML = '';

    products.forEach(product => {
        const productCard = `
            <div class="product-card">
                <img src="${product.image}" alt="${product.name}">
                <h3>${product.name}</h3>
                <p>$${product.price}</p>
                <p>Seller: ${product.seller}</p>
                <button onclick="addToCart(${product.id})">Add to Cart</button>
            </div>
        `;
        productGrid.innerHTML += productCard;
    });
}

// Check if user is logged in
function isLoggedIn() {
    const user = JSON.parse(localStorage.getItem('user'));
    return user !== null;
}

// Get all products from farmers
function getAllProducts() {
    const users = JSON.parse(localStorage.getItem('users')) || [];
    let allProducts = [];
    
    users.forEach(user => {
        if (user.type === 'farmer') {
            const products = JSON.parse(localStorage.getItem(`products_${user.email}`)) || [];
            // Add seller information to each product
            const productsWithSeller = products.map(product => ({
                ...product,
                seller: user.fullName
            }));
            allProducts = [...allProducts, ...productsWithSeller];
        }
    });
    
    return allProducts;
}

// Display products in grid
function displayProducts() {
    const productGrid = document.getElementById('productGrid');
    if (!productGrid) return;

    const products = getAllProducts();
    
    productGrid.innerHTML = products.map(product => `
        <div class="product-card">
            <img src="${product.image || 'images/default-product.png'}" alt="${product.name}">
            <div class="product-info">
                <h3>${product.name}</h3>
                <p class="price">₹${product.price} per ${product.unit}</p>
                <p class="seller">Seller: ${product.seller}</p>
                <p class="stock">Stock: ${product.stock} ${product.unit}</p>
                <button onclick="addToCart('${product.id}')" class="add-to-cart-btn">
                    <i class="fas fa-cart-plus"></i> Add to Cart
                </button>
            </div>
        </div>
    `).join('');
}

// Add to cart function
function addToCart(productId) {
    // Check login
    if (!isLoggedIn()) {
        showNotification('Please login to add items to cart', 'error');
        window.location.href = 'login.html';
        return;
    }

    try {
        // Get current user and their cart
        const user = JSON.parse(localStorage.getItem('user'));
        let cart = JSON.parse(localStorage.getItem(`cart_${user.email}`)) || [];
        
        // Find product from all products
        const allProducts = getAllProducts();
        const product = allProducts.find(p => p.id === productId);
        
        if (!product) {
            showNotification('Product not found', 'error');
            return;
        }

        // Check if product is already in cart
        const existingItemIndex = cart.findIndex(item => item.id === productId);
        
        if (existingItemIndex !== -1) {
            // Update quantity if product exists
            if (cart[existingItemIndex].quantity < product.stock) {
                cart[existingItemIndex].quantity += 1;
                showNotification('Cart updated successfully', 'success');
            } else {
                showNotification('Maximum stock limit reached', 'warning');
                return;
            }
        } else {
            // Add new product to cart
            cart.push({
                id: product.id,
                name: product.name,
                price: product.price,
                quantity: 1,
                stock: product.stock,
                unit: product.unit,
                image: product.image,
                supplier: product.seller
            });
            showNotification('Product added to cart', 'success');
        }

        // Save updated cart
        localStorage.setItem(`cart_${user.email}`, JSON.stringify(cart));
        
        // Update UI
        updateCartCount();
        updateCartDisplay();
        
    } catch (error) {
        console.error('Add to cart error:', error);
        showNotification('Error adding to cart', 'error');
    }
}

// Update cart item quantity
function updateCartItem(productId, newQuantity) {
    try {
        const user = JSON.parse(localStorage.getItem('user'));
        let cart = JSON.parse(localStorage.getItem(`cart_${user.email}`)) || [];
        
        const itemIndex = cart.findIndex(item => item.id === productId);
        
        if (itemIndex === -1) return;
        
        if (newQuantity <= 0) {
            // Remove item if quantity is 0 or less
            cart.splice(itemIndex, 1);
            showNotification('Item removed from cart', 'success');
        } else if (newQuantity <= cart[itemIndex].stock) {
            // Update quantity if within stock limit
            cart[itemIndex].quantity = newQuantity;
            showNotification('Cart updated', 'success');
        } else {
            showNotification('Not enough stock available', 'warning');
            return;
        }

        localStorage.setItem(`cart_${user.email}`, JSON.stringify(cart));
        updateCartCount();
        updateCartDisplay();
        
    } catch (error) {
        console.error('Update cart error:', error);
        showNotification('Error updating cart', 'error');
    }
}

// Remove item from cart
function removeFromCart(productId) {
    try {
        const user = JSON.parse(localStorage.getItem('user'));
        let cart = JSON.parse(localStorage.getItem(`cart_${user.email}`)) || [];
        
        cart = cart.filter(item => item.id !== productId);
        
        localStorage.setItem(`cart_${user.email}`, JSON.stringify(cart));
        showNotification('Item removed from cart', 'success');
        
        updateCartCount();
        updateCartDisplay();
        
    } catch (error) {
        console.error('Remove from cart error:', error);
        showNotification('Error removing item', 'error');
    }
}

// Show notification
function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// Update cart count badge
function updateCartCount() {
    const user = JSON.parse(localStorage.getItem('user'));
    if (!user) return;
    
    const cart = JSON.parse(localStorage.getItem(`cart_${user.email}`)) || [];
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    
    const cartCountElement = document.getElementById('cartCount');
    if (cartCountElement) {
        cartCountElement.textContent = count;
        cartCountElement.style.display = count > 0 ? 'flex' : 'none';
    }
}

// Update cart display
function updateCartDisplay() {
    const cartContainer = document.getElementById('cartContainer');
    if (!cartContainer) return;

    const user = JSON.parse(localStorage.getItem('user'));
    const cart = JSON.parse(localStorage.getItem(`cart_${user.email}`)) || [];

    if (cart.length === 0) {
        cartContainer.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <p>Your cart is empty</p>
                <a href="products.html" class="browse-products-btn">Browse Products</a>
            </div>
        `;
        return;
    }

    let total = 0;
    cartContainer.innerHTML = `
        <div class="cart-items">
            ${cart.map(item => {
                const itemTotal = item.price * item.quantity;
                total += itemTotal;
                return `
                    <div class="cart-item">
                        <div class="item-image">
                            <img src="${item.image || 'images/default-product.png'}" alt="${item.name}">
                        </div>
                        <div class="item-details">
                            <h4>${item.name}</h4>
                            <p class="supplier">Seller: ${item.supplier}</p>
                            <p class="price">₹${item.price} per unit</p>
                        </div>
                        <div class="item-quantity">
                            <button onclick="updateCartItem(${item.id}, ${item.quantity - 1})" 
                                    ${item.quantity <= 1 ? 'disabled' : ''}>
                                <i class="fas fa-minus"></i>
                            </button>
                            <span>${item.quantity}</span>
                            <button onclick="updateCartItem(${item.id}, ${item.quantity + 1})"
                                    ${item.quantity >= item.stock ? 'disabled' : ''}>
                                <i class="fas fa-plus"></i>
                            </button>
                        </div>
                        <div class="item-total">
                            <p>₹${itemTotal.toFixed(2)}</p>
                        </div>
                        <button class="remove-item" onclick="removeFromCart(${item.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                `;
            }).join('')}
        </div>
        <div class="cart-summary">
            <div class="summary-details">
                <div class="summary-row">
                    <span>Subtotal:</span>
                    <span>₹${total.toFixed(2)}</span>
                </div>
                <div class="summary-row">
                    <span>Delivery:</span>
                    <span>${total > 500 ? 'Free' : '₹50.00'}</span>
                </div>
                <div class="summary-row total">
                    <span>Total:</span>
                    <span>₹${(total + (total > 500 ? 0 : 50)).toFixed(2)}</span>
                </div>
            </div>
            <button class="checkout-btn" onclick="proceedToCheckout()">
                <i class="fas fa-shopping-cart"></i>
                Proceed to Checkout
            </button>
        </div>
    `;
}

// Initialize the page
document.addEventListener('DOMContentLoaded', () => {
    displayProducts(); // Display all products
    updateCartCount();
    updateCartDisplay();
}); 