document.addEventListener('DOMContentLoaded', () => {
    const slider = document.getElementById('productSlider');
    const prevBtn = document.querySelector('.prev-btn');
    const nextBtn = document.querySelector('.next-btn');
    
    // Sample featured products
    const featuredProducts = [
        {
            id: 1,
            name: "Fresh Tomatoes",
            price: 40,
            seller: "Ram Singh",
            image: "images/tomato.png"
        },
        {
            id: 2,
            name: "Fresh Onions",
            price: 40,
            seller: "Ram Singh",
            image: "images/onion.jpeg"
        },
        {
            id: 3,
            name: "Fresh Potatoes",
            price: 20,
            seller: "Shyam Kumar",
            image: "images/patato.jpeg"
        },
        {
            id: 4,
            name: "Organic Rice",
            price: 80,
            seller: "Krishna Farms",
            image: "images/grain.png"
        },
        {
            id: 5,
            name: "Fresh Apples",
            price: 120,
            seller: "Mountain Orchards",
            image: "images/apple.png"
        }
    ];

    // Load featured products into slider with cloned items for infinite scroll
    function loadFeaturedProducts() {
        // Clone first and last items for infinite effect
        const productsToShow = [
            ...featuredProducts.slice(-2), // Clone last two items
            ...featuredProducts,
            ...featuredProducts.slice(0, 2) // Clone first two items
        ];

        productsToShow.forEach((product, index) => {
            const productCard = `
                <div class="slider-card" data-index="${index}">
                    <img src="${product.image}" alt="${product.name}">
                    <div class="slider-card-info">
                        <h3>${product.name}</h3>
                        <div class="slider-card-price">₹${product.price}</div>
                        <div class="slider-card-seller">Seller: ${product.seller}</div>
                        <button class="add-to-cart" onclick="addToCart(${product.id})">
                            Add to Cart
                        </button>
                    </div>
                </div>
            `;
            slider.innerHTML += productCard;
        });

        // Set initial position to show first actual item
        setTimeout(() => {
            slider.scrollLeft = 2 * cardWidth;
        }, 100);
    }

    const cardWidth = 300; // Width of card + gap
    let isScrolling = false;

    function updateSliderPosition() {
        const totalWidth = slider.scrollWidth;
        const scrollPosition = slider.scrollLeft;
        const visibleWidth = slider.offsetWidth;

        if (scrollPosition === 0) {
            // If at start, jump to end-2
            slider.scrollLeft = totalWidth - (visibleWidth + 2 * cardWidth);
        } else if (scrollPosition >= totalWidth - visibleWidth) {
            // If at end, jump to start+2
            slider.scrollLeft = 2 * cardWidth;
        }
        isScrolling = false;
    }

    nextBtn.addEventListener('click', () => {
        if (isScrolling) return;
        isScrolling = true;
        slider.scrollLeft += cardWidth;
        setTimeout(updateSliderPosition, 500);
    });

    prevBtn.addEventListener('click', () => {
        if (isScrolling) return;
        isScrolling = true;
        slider.scrollLeft -= cardWidth;
        setTimeout(updateSliderPosition, 500);
    });

    slider.addEventListener('scroll', () => {
        if (!isScrolling) {
            updateSliderPosition();
        }
    });

    // Initialize slider
    loadFeaturedProducts();
});

// Cart functionality
function addToCart(productId) {
    if (!isLoggedIn()) {
        alert('Please login to add items to cart');
        window.location.href = 'pages/login.html';
        return;
    }

    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const product = featuredProducts.find(p => p.id === productId);
    
    if (product) {
        // Check if product already exists in cart
        const existingProductIndex = cart.findIndex(item => item.id === productId);
        
        if (existingProductIndex !== -1) {
            // If product exists, increment quantity
            cart[existingProductIndex].quantity = (cart[existingProductIndex].quantity || 1) + 1;
        } else {
            // If product doesn't exist, add it with quantity 1
            cart.push({
                ...product,
                quantity: 1
            });
        }
        
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartCount();
        showAddToCartNotification();
    }
}

function updateCartCount() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const totalItems = cart.reduce((total, item) => total + (item.quantity || 1), 0);
    
    // Update cart count in navbar
    const cartCount = document.createElement('span');
    cartCount.className = 'cart-count';
    cartCount.textContent = totalItems;
    
    const cartLink = document.querySelector('a[href="pages/cart.html"]');
    const existingCount = cartLink.querySelector('.cart-count');
    
    if (existingCount) {
        existingCount.textContent = totalItems;
    } else {
        cartLink.appendChild(cartCount);
    }
}

function showAddToCartNotification() {
    const notification = document.createElement('div');
    notification.className = 'cart-notification';
    notification.textContent = 'Product added to cart!';
    
    document.body.appendChild(notification);
    
    // Remove notification after 2 seconds
    setTimeout(() => {
        notification.remove();
    }, 2000);
} 