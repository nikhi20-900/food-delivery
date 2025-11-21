// Global State
let cart = [];
let isFirstOrder = true; // Track if this is the first order
let deliveryFee = 2.99; // Standard delivery fee

// DOM Elements
const cartBtn = document.getElementById('cartBtn');
const cartSidebar = document.getElementById('cartSidebar');
const cartOverlay = document.getElementById('cartOverlay');
const closeCart = document.getElementById('closeCart');
const cartBody = document.getElementById('cartBody');
const cartCount = document.getElementById('cartCount');
const cartSubtotal = document.getElementById('cartSubtotal');
const deliveryFeeElement = document.getElementById('deliveryFee');
const deliveryRow = document.getElementById('deliveryRow');
const cartTotal = document.getElementById('cartTotal');
const checkoutBtn = document.getElementById('checkoutBtn');
const filterButtons = document.querySelectorAll('.filter-btn');
const menuGrid = document.getElementById('menuGrid');
const toast = document.getElementById('toast');
const firstOrderBadge = document.getElementById('firstOrderBadge');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Check if user has placed an order before (using localStorage)
    const hasOrderedBefore = localStorage.getItem('hasOrderedBefore');
    if (hasOrderedBefore === 'true') {
        isFirstOrder = false;
        updateDeliveryDisplay();
    } else {
        // Show first order badge animation
        firstOrderBadge.classList.add('free-active');
    }

    // Load cart from localStorage
    loadCart();
    
    // Setup event listeners
    setupEventListeners();
    
    // Animate menu items on scroll
    setupScrollAnimations();
});

// Event Listeners
function setupEventListeners() {
    // Cart toggle
    cartBtn.addEventListener('click', openCart);
    closeCart.addEventListener('click', closeCartSidebar);
    cartOverlay.addEventListener('click', closeCartSidebar);
    checkoutBtn.addEventListener('click', handleCheckout);

    // Filter buttons
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all buttons
            filterButtons.forEach(b => b.classList.remove('active'));
            // Add active class to clicked button
            btn.classList.add('active');
            
            // Filter menu items
            const category = btn.dataset.category;
            filterMenuItems(category);
        });
    });

    // Add to cart buttons (event delegation)
    document.addEventListener('click', (e) => {
        if (e.target.closest('.add-to-cart-btn')) {
            const btn = e.target.closest('.add-to-cart-btn');
            const id = btn.dataset.id;
            const name = btn.dataset.name;
            const price = parseFloat(btn.dataset.price);
            
            addToCart({ id, name, price });
        }
    });

    // Quantity controls (event delegation)
    document.addEventListener('click', (e) => {
        if (e.target.closest('.quantity-btn')) {
            const btn = e.target.closest('.quantity-btn');
            const itemId = btn.dataset.itemId;
            const action = btn.dataset.action;
            
            updateQuantity(itemId, action);
        }
    });

    // Remove item (event delegation)
    document.addEventListener('click', (e) => {
        if (e.target.closest('.remove-item-btn')) {
            const btn = e.target.closest('.remove-item-btn');
            const itemId = btn.dataset.itemId;
            
            removeFromCart(itemId);
        }
    });

    // Smooth scroll for navigation links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
}

// Cart Functions
function addToCart(item) {
    const existingItem = cart.find(cartItem => cartItem.id === item.id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...item,
            quantity: 1
        });
    }
    
    updateCart();
    saveCart();
    showToast(`${item.name} added to cart!`, 'success');
    
    // Animate cart button
    animateCartButton();
}

function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    updateCart();
    saveCart();
    showToast('Item removed from cart', 'info');
}

function updateQuantity(itemId, action) {
    const item = cart.find(cartItem => cartItem.id === itemId);
    
    if (!item) return;
    
    if (action === 'increase') {
        item.quantity += 1;
    } else if (action === 'decrease') {
        item.quantity -= 1;
        if (item.quantity <= 0) {
            removeFromCart(itemId);
            return;
        }
    }
    
    updateCart();
    saveCart();
}

function updateCart() {
    // Update cart count
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems;
    cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
    
    // Update cart display
    if (cart.length === 0) {
        cartBody.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <p>Your cart is empty</p>
                <span>Add items to get started!</span>
            </div>
        `;
        cartSubtotal.textContent = '$0.00';
        deliveryFeeElement.textContent = '$0.00';
        cartTotal.textContent = '$0.00';
        return;
    }
    
    // Calculate subtotal
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Calculate delivery fee (FREE for first order)
    const currentDeliveryFee = isFirstOrder ? 0 : deliveryFee;
    
    // Calculate total
    const total = subtotal + currentDeliveryFee;
    
    // Update display
    cartSubtotal.textContent = `$${subtotal.toFixed(2)}`;
    deliveryFeeElement.textContent = isFirstOrder ? 'FREE!' : `$${currentDeliveryFee.toFixed(2)}`;
    updateDeliveryDisplay();
    cartTotal.textContent = `$${total.toFixed(2)}`;
    
    // Render cart items
    cartBody.innerHTML = cart.map(item => `
        <div class="cart-item">
            <img src="https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=100&h=100&fit=crop" 
                 alt="${item.name}" class="cart-item-image">
            <div class="cart-item-details">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">$${item.price.toFixed(2)}</div>
                <div class="cart-item-controls">
                    <button class="quantity-btn" data-item-id="${item.id}" data-action="decrease">
                        <i class="fas fa-minus"></i>
                    </button>
                    <span class="quantity">${item.quantity}</span>
                    <button class="quantity-btn" data-item-id="${item.id}" data-action="increase">
                        <i class="fas fa-plus"></i>
                    </button>
                    <button class="remove-item-btn" data-item-id="${item.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function updateDeliveryDisplay() {
    if (isFirstOrder) {
        deliveryRow.classList.add('free');
        deliveryRow.innerHTML = `
            <span>
                <i class="fas fa-gift"></i>
                Delivery Fee (First Order FREE!)
            </span>
            <span>FREE!</span>
        `;
    } else {
        deliveryRow.classList.remove('free');
        deliveryRow.innerHTML = `
            <span>
                <i class="fas fa-truck"></i>
                Delivery Fee
            </span>
            <span id="deliveryFee">$${deliveryFee.toFixed(2)}</span>
        `;
    }
}

function openCart() {
    cartSidebar.classList.add('open');
    cartOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCartSidebar() {
    cartSidebar.classList.remove('open');
    cartOverlay.classList.remove('active');
    document.body.style.overflow = '';
}

function handleCheckout() {
    if (cart.length === 0) {
        showToast('Your cart is empty!', 'error');
        return;
    }
    
    // Calculate totals
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const currentDeliveryFee = isFirstOrder ? 0 : deliveryFee;
    const total = subtotal + currentDeliveryFee;
    
    // Show success message
    showToast(`Order placed! Total: $${total.toFixed(2)}${isFirstOrder ? ' (Free Delivery!)' : ''}`, 'success');
    
    // Mark as ordered (no longer first order)
    if (isFirstOrder) {
        isFirstOrder = false;
        localStorage.setItem('hasOrderedBefore', 'true');
        firstOrderBadge.classList.remove('free-active');
        updateDeliveryDisplay();
    }
    
    // Clear cart
    cart = [];
    updateCart();
    saveCart();
    
    // Close cart after delay
    setTimeout(() => {
        closeCartSidebar();
    }, 2000);
}

// Filter Functions
function filterMenuItems(category) {
    const menuItems = document.querySelectorAll('.menu-item');
    
    menuItems.forEach(item => {
        if (category === 'all' || item.dataset.category === category) {
            item.style.display = 'block';
            item.style.animation = 'fadeInUp 0.5s ease forwards';
        } else {
            item.style.display = 'none';
        }
    });
}

// Animation Functions
function animateCartButton() {
    cartBtn.style.transform = 'scale(1.2)';
    setTimeout(() => {
        cartBtn.style.transform = 'scale(1)';
    }, 200);
}

function setupScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    document.querySelectorAll('.menu-item').forEach(item => {
        observer.observe(item);
    });
}

// Toast Notification
function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    // Add icon based on type
    const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';
    toast.innerHTML = `<span style="font-weight: 600;">${icon}</span> ${message}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// LocalStorage Functions
function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function loadCart() {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
        updateCart();
    }
}

// Food Item Animations on Page Load
window.addEventListener('load', () => {
    const foodItems = document.querySelectorAll('.food-item');
    foodItems.forEach((item, index) => {
        setTimeout(() => {
            item.style.animation = `floatFood 6s ease-in-out infinite`;
            item.style.opacity = '1';
        }, index * 200);
    });
});

// Add parallax effect to hero section
window.addEventListener('scroll', () => {
    const scrolled = window.pageYOffset;
    const hero = document.querySelector('.hero');
    if (hero) {
        hero.style.transform = `translateY(${scrolled * 0.5}px)`;
    }
});

// Add hover effects to menu items
document.querySelectorAll('.menu-item').forEach(item => {
    item.addEventListener('mouseenter', function() {
        this.style.transform = 'translateY(-10px) scale(1.02)';
    });
    
    item.addEventListener('mouseleave', function() {
        this.style.transform = 'translateY(0) scale(1)';
    });
});

// Mobile menu toggle (if needed)
const menuToggle = document.getElementById('menuToggle');
if (menuToggle) {
    menuToggle.addEventListener('click', () => {
        const navMenu = document.querySelector('.nav-menu');
        navMenu.classList.toggle('active');
    });
}