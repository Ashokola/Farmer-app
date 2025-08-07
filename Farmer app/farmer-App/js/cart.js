// Cart functionality
let cart = JSON.parse(localStorage.getItem('cart')) || [];

function displayCart() {
    const cartItems = document.getElementById('cartItems');
    const subtotalElement = document.getElementById('subtotal');
    const totalElement = document.getElementById('total');
    const shippingElement = document.getElementById('shipping');
    
    if (!cartItems) return; // Exit if not on cart page
    
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <p>Your cart is empty</p>
                <a href="products.html" class="continue-shopping">Continue Shopping</a>
            </div>
        `;
        updateCartSummary(0);
        return;
    }

    let subtotal = 0;
    const shipping = 50; // Fixed shipping cost

    cartItems.innerHTML = cart.map((item, index) => {
        const itemTotal = item.price * (item.quantity || 1);
        subtotal += itemTotal;
        
        return `
            <div class="cart-item">
                <div class="item-image">
                    <img src="${item.image}" alt="${item.name}">
                </div>
                <div class="item-details">
                    <h3>${item.name}</h3>
                    <p class="seller">Seller: ${item.seller}</p>
                    <p class="price">₹${item.price} per item</p>
                </div>
                <div class="quantity-controls">
                    <button onclick="updateQuantity(${index}, -1)" ${item.quantity <= 1 ? 'disabled' : ''}>
                        <i class="fas fa-minus"></i>
                    </button>
                    <span>${item.quantity || 1}</span>
                    <button onclick="updateQuantity(${index}, 1)">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
                <div class="item-total">
                    ₹${itemTotal.toFixed(2)}
                </div>
                <button class="remove-item" onclick="removeItem(${index})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    }).join('');

    updateCartSummary(subtotal);
}

function updateCartSummary(subtotal) {
    const shipping = cart.length > 0 ? 50 : 0;
    const total = subtotal + shipping;

    const summaryElement = document.querySelector('.cart-summary');
    if (summaryElement) {
        summaryElement.innerHTML = `
            <h3>Order Summary</h3>
            <div class="summary-item">
                <span>Subtotal:</span>
                <span>₹${subtotal.toFixed(2)}</span>
            </div>
            <div class="summary-item">
                <span>Shipping:</span>
                <span>₹${shipping.toFixed(2)}</span>
            </div>
            <div class="summary-item total">
                <span>Total:</span>
                <span>₹${total.toFixed(2)}</span>
            </div>
            ${cart.length > 0 ? `
                <button class="checkout-button" onclick="proceedToCheckout()">
                    Proceed to Checkout
                </button>
            ` : ''}
        `;
    }
}

function updateQuantity(index, change) {
    if (!cart[index]) return;
    
    const newQuantity = (cart[index].quantity || 1) + change;
    if (newQuantity < 1) return;
    
    cart[index].quantity = newQuantity;
    localStorage.setItem('cart', JSON.stringify(cart));
    displayCart();
    updateCartCount();
}

function removeItem(index) {
    cart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    displayCart();
    updateCartCount();
    showNotification('Item removed from cart');
}

function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const totalItems = cart.reduce((total, item) => total + (item.quantity || 1), 0);
    
    const cartLinks = document.querySelectorAll('a[href*="cart.html"]');
    cartLinks.forEach(cartLink => {
        let cartCount = cartLink.querySelector('.cart-count');
        if (!cartCount) {
            cartCount = document.createElement('span');
            cartCount.className = 'cart-count';
            cartLink.appendChild(cartCount);
        }
        cartCount.textContent = totalItems;
    });
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'cart-notification';
    notification.innerHTML = `
        <i class="fas fa-check-circle"></i>
        ${message}
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

function proceedToCheckout() {
    if (!isLoggedIn()) {
        showNotification('Please login to checkout');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return;
    }
    
    // Save cart data for order processing
    localStorage.setItem('checkout_cart', JSON.stringify(cart));
    window.location.href = 'checkout.html';
}

// Initialize cart display
document.addEventListener('DOMContentLoaded', () => {
    displayCart();
    updateCartCount();
}); 