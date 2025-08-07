// Sample product data (In a real application, this would come from a backend)
const products = [
    {
        id: 1,
        name: "Fresh Tomatoes",
        price: 40,
        seller: "Ram Singh",
        type: "vegetable",
        image: "../images/tomato.png",
        category: "vegetables"
    },
    {
        id: 2,
        name: "Fresh Onions",
        price: 40,
        seller: "Ram Singh",
        type: "vegetable",
        image: "../images/onion.jpeg",
        category: "vegetables"
    },
    {
        id: 3,
        name: "Fresh Carots",
        price: 35,
        seller: "Shyam Kumar",
        type: "vegetable",
        image: "../images/carot.jpeg",
        category: "vegetables"
    },
    {
        id: 4,
        name: "Organic Rice",
        price: 80,
        seller: "Krishna Farms",
        type: "grain",
        image: "../images/grain.png",
        category: "grains"
    },
    {
        id: 5,
        name: "Fresh Apples",
        price: 220,
        seller: "Mountain Orchards",
        type: "fruit",
        image: "../images/apple.png",
        category: "fruits"
    },
    {
        id:6,
        name: "Fresh Potato",
        price:20,
        seller:"Raja Babu",
        type:"vegetable",
        image:"../images/patato.jpeg",
        category:"vegetables"
    },
    {
        id:7,
        name:"Fresh Cucumber",
        price:45,
        seller:"Ram Babu",
        type:"vegetable",
        image:"../images/cucumber.jpeg",
        category:"vegetables"
    },
    {
        id:8,
        name:"Fresh Green bell pepper",
        price:130,
        seller:"Ramesh Kumar",
        type:"vegetable",
        image:"../images/green-bell-pepper.jpeg",
        category:"vegetables"
    },
    {
        id:9,
        name:"Fresh Dragon Fruit",
        price:310,
        seller:"Ramesh Kumar",
        type:"Fruit",
        image:"../images/Dragon-fruit.png",
        category:"Fruits"
    }
];

// Function to display products
function displayProducts(productsToShow) {
    const productsGrid = document.getElementById('productsGrid');
    productsGrid.innerHTML = '';

    productsToShow.forEach(product => {
        const productCard = `
            <div class="product-card">
                <img src="${product.image}" alt="${product.name}">
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <div class="product-price">₹${product.price}</div>
                    <div class="product-seller">Seller: ${product.seller}</div>
                    <button class="add-to-cart" onclick="addToCart(${product.id})">
                        Add to Cart
                    </button>
                </div>
            </div>
        `;
        productsGrid.innerHTML += productCard;
    });
}

// Filter functionality
function applyFilters() {
    let filteredProducts = [...products];

    // Category filters
    const selectedCategories = Array.from(document.querySelectorAll('.filter-options input[type="checkbox"]:checked'))
        .map(checkbox => checkbox.value);

    if (selectedCategories.length > 0) {
        filteredProducts = filteredProducts.filter(product => 
            selectedCategories.includes(product.category)
        );
    }

    // Price range
    const minPrice = parseInt(document.getElementById('minPrice').value) || 0;
    const maxPrice = parseInt(document.getElementById('maxPrice').value) || Infinity;

    filteredProducts = filteredProducts.filter(product => 
        product.price >= minPrice && product.price <= maxPrice
    );

    // Sort products
    const sortBy = document.getElementById('sortBy').value;
    switch(sortBy) {
        case 'price-low':
            filteredProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            filteredProducts.sort((a, b) => b.price - a.price);
            break;
        case 'name':
            filteredProducts.sort((a, b) => a.name.localeCompare(b.name));
            break;
    }

    displayProducts(filteredProducts);
}

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    displayProducts(products);

    // Add event listeners
    document.querySelector('.apply-filters').addEventListener('click', applyFilters);
    document.getElementById('sortBy').addEventListener('change', applyFilters);
    updateCartCount();
});

// Cart functionality
function addToCart(productId) {
    if (!isLoggedIn()) {
        alert('Please login to add items to cart');
        window.location.href = 'login.html';
        return;
    }

    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const product = products.find(p => p.id === productId);
    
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

// Add cart count update function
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

// Add notification function
function showAddToCartNotification() {
    const notification = document.createElement('div');
    notification.className = 'cart-notification';
    notification.innerHTML = `
        <i class="fas fa-check-circle"></i>
        Product added to cart!
    `;
    
    document.body.appendChild(notification);
    
    // Remove notification after 2 seconds
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 300);
    }, 2000);
} 