// API endpoints configuration based on your PHP files
const API_ENDPOINTS = {
  USER_INFO: "php/fetch_userInfo.php",
  USER_DATA: "php/get_user_data.php",
  PRODUCTS: "php/getProducts.php",
  CLIENT_ORDERS: "php/getClientOrders.php",
  ORDER_DETAILS: "php/getOrderDetails.php",
  PLACE_ORDER: "php/checkout.php",
  UPDATE_PROFILE: "php/update_profile.php",
  UPDATE_PASSWORD: "php/update_password.php",
  PROFILE: "php/profile.php",
  SETTINGS: "php/settings.php",
  VERIFY_EMAIL: "php/verify_email.php",
  RESEND_VERIFICATION: "php/resend_verification.php",
  CHECK_LOCKOUT: "php/check_lockout.php",
};

// Global state
const APP_STATE = {
  user: null,
  cart: [],
  menuItems: [],
  currentOrders: [],
  orderHistory: [],
};

// Authentication & User Management
class AuthManager {
  static async checkAuthentication() {
    try {
      const response = await fetch(API_ENDPOINTS.USER_INFO);
      const data = await response.json();

      if (!data.success) {
        window.location.href = "index.html";
        return false;
      }
      return true;
    } catch (error) {
      console.error("Authentication check failed:", error);
      window.location.href = "index.html";
      return false;
    }
  }

  static async fetchUserInfo() {
    try {
      const response = await fetch(API_ENDPOINTS.USER_INFO);
      const data = await response.json();

      if (data.success) {
        APP_STATE.user = data.user;
        this.updateUserInterface(data.user);
        return data.user;
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      console.error("Error fetching user info:", error);
      this.showError("Failed to load user information");
      return null;
    }
  }

  static async fetchUserData() {
    try {
      const response = await fetch(API_ENDPOINTS.USER_DATA);
      const data = await response.json();

      if (data.success) {
        return data.user;
      }
      return null;
    } catch (error) {
      console.error("Error fetching user data:", error);
      return null;
    }
  }

  static updateUserInterface(user) {
    const fullnameElement = document.getElementById("fullname");
    const userAvatar = document.querySelector(".user-avatar");

    if (fullnameElement) {
      fullnameElement.textContent = `Hi, ${
        user.fullname || user.firstname || "User"
      }!`;
    }

    if (userAvatar) {
      const initials = this.getInitials(user.fullname || user.firstname || "U");
      userAvatar.textContent = initials;
    }
  }

  static getInitials(name) {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  }

  static async logout() {
    try {
      // Clear client-side data
      APP_STATE.user = null;
      APP_STATE.cart = [];
      localStorage.removeItem("userToken");
      sessionStorage.clear();

      // Redirect to login page
      window.location.href = "index.html";
    } catch (error) {
      console.error("Logout error:", error);
      window.location.href = "index.html";
    }
  }

  static async checkLockoutStatus() {
    try {
      const response = await fetch(API_ENDPOINTS.CHECK_LOCKOUT);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Lockout check failed:", error);
      return { locked: false };
    }
  }
}

// Products & Menu Management
class ProductManager {
  static async fetchProducts(category = "all") {
    try {
      const url =
        category === "all"
          ? API_ENDPOINTS.PRODUCTS
          : `${API_ENDPOINTS.PRODUCTS}?category=${category}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.success) {
        APP_STATE.menuItems = data.products;
        this.renderProducts(data.products);
        return data.products;
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
      this.showError("Failed to load menu items");
      return [];
    }
  }

  static async fetchTodaysSpecials() {
    try {
      const response = await fetch(`${API_ENDPOINTS.PRODUCTS}?special=true`);
      const data = await response.json();

      if (data.success) {
        APP_STATE.todaysSpecials = data.products;
        this.renderTodaysSpecials(data.products);
        return data.products;
      } else {
        // If no specials, use featured products
        return this.fetchFeaturedProducts();
      }
    } catch (error) {
      console.error("Error fetching specials:", error);
      return this.fetchFeaturedProducts();
    }
  }

  static async fetchFeaturedProducts() {
    try {
      const response = await fetch(`${API_ENDPOINTS.PRODUCTS}?featured=true`);
      const data = await response.json();

      if (data.success) {
        APP_STATE.todaysSpecials = data.products;
        this.renderTodaysSpecials(data.products);
        return data.products;
      }
      return [];
    } catch (error) {
      console.error("Error fetching featured products:", error);
      return [];
    }
  }

  static renderProducts(products) {
    const menuContainer = document.querySelector(
      ".card:last-child .card-content"
    );
    if (!menuContainer) return;

    if (products.length === 0) {
      menuContainer.innerHTML =
        '<p class="no-products">No products available at the moment.</p>';
      return;
    }

    menuContainer.innerHTML = products
      .map((product) => this.createProductHTML(product))
      .join("");
    this.attachProductEventListeners();
  }

  static renderTodaysSpecials(specials) {
    const specialsContainer = document.querySelector(
      ".dashboard-cards .card:first-child .card-content"
    );
    if (!specialsContainer) return;

    if (specials.length === 0) {
      specialsContainer.innerHTML =
        '<p class="no-specials">No specials today.</p>';
      return;
    }

    specialsContainer.innerHTML = specials
      .map((product) => this.createProductHTML(product, true))
      .join("");
    this.attachProductEventListeners();
  }

  static createProductHTML(product, isSpecial = false) {
    const isOutOfStock = product.stock <= 0;
    const isLowStock = product.stock > 0 && product.stock <= 10;
    const buttonText = isOutOfStock
      ? "Out of Stock"
      : isSpecial
      ? "Add"
      : "Add to Cart";

    return `
            <div class="menu-item" data-product-id="${product.id}">
                <img src="${product.image_url || product.image}" alt="${
      product.name
    }" 
                     onerror="this.src='https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=500&auto=format&fit=crop&q=60'">
                <div class="menu-details">
                    <h4>${product.name}</h4>
                    <p>${product.description || "No description available"}</p>
                    <div class="price">₱${product.price} 
                        <span class="stock ${isLowStock ? "low" : ""} ${
      isOutOfStock ? "out" : ""
    }">
                            ${
                              isOutOfStock
                                ? "Out of Stock"
                                : `${product.quantity} left`
                            }
                        </span>
                    </div>
                </div>
                <button class="add-to-cart" ${isOutOfStock ? "disabled" : ""}>
                    ${buttonText}
                </button>
            </div>
        `;
  }

  static attachProductEventListeners() {
    document.querySelectorAll(".add-to-cart").forEach((button) => {
      button.addEventListener("click", function () {
        if (this.disabled) return;

        const menuItem = this.closest(".menu-item");
        const productId = menuItem.dataset.productId;
        const product =
          APP_STATE.menuItems.find((p) => p.id == productId) ||
          APP_STATE.todaysSpecials.find((p) => p.id == productId);

        if (product) {
          CartManager.addToCart(product);
        }
      });
    });
  }

  static filterProductsByCategory(category) {
    if (category === "All Categories") {
      this.renderProducts(APP_STATE.menuItems);
    } else {
      const filteredProducts = APP_STATE.menuItems.filter(
        (product) => product.category === category
      );
      this.renderProducts(filteredProducts);
    }
  }
}

// Orders Management
class OrderManager {
  static async fetchCurrentOrders() {
    try {
      const response = await fetch(API_ENDPOINTS.CLIENT_ORDERS);
      const data = await response.json();

      if (data.success) {
        APP_STATE.currentOrders = data.orders;
        this.renderCurrentOrders(data.orders);
        return data.orders;
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      console.error("Error fetching current orders:", error);
      this.showError("Failed to load current orders");
      return [];
    }
  }

  static async fetchOrderHistory() {
    try {
      const response = await fetch(
        `${API_ENDPOINTS.CLIENT_ORDERS}?history=true`
      );
      const data = await response.json();

      if (data.success) {
        APP_STATE.orderHistory = data.orders;
        return data.orders;
      }
      return [];
    } catch (error) {
      console.error("Error fetching order history:", error);
      return [];
    }
  }

  static async fetchOrderDetails(orderId) {
    try {
      const response = await fetch(
        `${API_ENDPOINTS.ORDER_DETAILS}?order_id=${orderId}`
      );
      const data = await response.json();

      if (data.success) {
        return data.order;
      }
      return null;
    } catch (error) {
      console.error("Error fetching order details:", error);
      return null;
    }
  }

  static renderCurrentOrders(orders) {
    const ordersContainer = document.querySelector(
      ".dashboard-cards .card:nth-child(2) .card-content"
    );
    if (!ordersContainer) return;

    const currentOrders = orders.filter(
      (order) =>
        order.status === "pending" ||
        order.status === "preparing" ||
        order.status === "ready"
    );

    if (currentOrders.length === 0) {
      ordersContainer.innerHTML = '<p class="no-orders">No current orders</p>';
      return;
    }

    ordersContainer.innerHTML = currentOrders
      .map(
        (order) => `
            <div class="order-item" data-order-id="${order.id}">
                <div>
                    <h5>Order #${order.transaction_id || order.id}</h5>
                    <p>${this.formatOrderItems(order.items)}</p>
                    <small>Pickup: ${order.pickup_time}</small>
                </div>
                <span class="order-status status-${order.status}">
                    ${this.getStatusText(order.status)}
                </span>
            </div>
        `
      )
      .join("");

    // Add click event to view order details
    this.attachOrderEventListeners();
  }

  static formatOrderItems(items) {
    if (Array.isArray(items)) {
      return items.slice(0, 2).join(", ") + (items.length > 2 ? "..." : "");
    }
    return typeof items === "string" ? items : "Items not available";
  }

  static formatDateTime(dateTime) {
    if (!dateTime) return "Not set";
    const date = new Date(dateTime);
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }

  static getStatusText(status) {
    const statusMap = {
      pending: "Pending",
      preparing: "Preparing",
      ready: "Ready for Pickup",
      completed: "Completed",
      cancelled: "Cancelled",
    };
    return statusMap[status] || status;
  }

  static attachOrderEventListeners() {
    document.querySelectorAll(".order-item").forEach((item) => {
      item.addEventListener("click", function () {
        const orderId = this.dataset.orderId;
        window.location.href = `order-details.html?order_id=${orderId}`;
      });
    });
  }

  static async reorder(orderId) {
    try {
      const order = await this.fetchOrderDetails(orderId);
      if (order && order.items) {
        // Clear current cart
        APP_STATE.cart = [];

        // Add order items to cart
        order.items.forEach((item) => {
          CartManager.addToCart(item);
        });

        CartManager.showCartModal();
        this.showSuccess("Items added to cart from previous order");
      }
    } catch (error) {
      console.error("Error reordering:", error);
      this.showError("Failed to reorder");
    }
  }
}

// Cart & Checkout Management
class CartManager {
  static addToCart(product) {
    const existingItem = APP_STATE.cart.find((item) => item.id === product.id);

    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        this.showError(`Only ${product.stock} ${product.name} available`);
        return;
      }
      existingItem.quantity += 1;
    } else {
      if (product.stock <= 0) {
        this.showError(`${product.name} is out of stock`);
        return;
      }
      APP_STATE.cart.push({
        id: product.id,
        name: product.name,
        price: parseFloat(product.price),
        image: product.image_url || product.image,
        stock: parseInt(product.stock),
        quantity: 1,
      });
    }

    this.showCartModal();
    this.updateCartDisplay();
    this.showSuccess(`${product.name} added to cart`);
  }

  static removeFromCart(productId) {
    APP_STATE.cart = APP_STATE.cart.filter((item) => item.id !== productId);
    this.updateCartDisplay();
    this.showSuccess("Item removed from cart");
  }

  static updateQuantity(productId, newQuantity) {
    const item = APP_STATE.cart.find((item) => item.id === productId);
    if (item) {
      if (newQuantity <= 0) {
        this.removeFromCart(productId);
      } else if (newQuantity > item.stock) {
        this.showError(`Only ${item.stock} ${item.name} available`);
      } else {
        item.quantity = newQuantity;
        this.updateCartDisplay();
      }
    }
  }

  static updateCartDisplay() {
    const cartTotalElement = document.querySelector(
      ".cart-total span:last-child"
    );

    if (cartTotalElement) {
      const total = this.calculateTotal();
      cartTotalElement.textContent = `₱${total.toFixed(2)}`;
    }

    this.renderCartItems();
  }

  static renderCartItems() {
    const cartItemsContainer = document.querySelector(".cart-items");
    if (!cartItemsContainer) return;

    if (APP_STATE.cart.length === 0) {
      cartItemsContainer.innerHTML =
        '<p class="empty-cart">Your cart is empty</p>';
      return;
    }

    cartItemsContainer.innerHTML = APP_STATE.cart
      .map(
        (item) => `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}" 
                     onerror="this.src='https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=100&auto=format&fit=crop&q=60'">
                <div class="item-info">
                    <h5>${item.name}</h5>
                    <p class="item-price">₱${item.price.toFixed(2)}</p>
                </div>
                <div class="item-controls">
                    <button class="quantity-btn" onclick="CartManager.updateQuantity(${
                      item.id
                    }, ${item.quantity - 1})">-</button>
                    <span class="quantity">${item.quantity}</span>
                    <button class="quantity-btn" onclick="CartManager.updateQuantity(${
                      item.id
                    }, ${item.quantity + 1})">+</button>
                    <button class="remove-btn" onclick="CartManager.removeFromCart(${
                      item.id
                    })">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                <div class="item-total">
                    ₱${(item.price * item.quantity).toFixed(2)}
                </div>
            </div>
        `
      )
      .join("");
  }

  static showCartModal() {
    const cartModal = document.getElementById("cartModal");
    if (cartModal) {
      cartModal.style.display = "flex";
      this.initializePickupOptions();
    }
  }

  static hideCartModal() {
    const cartModal = document.getElementById("cartModal");
    if (cartModal) {
      cartModal.style.display = "none";
    }
  }

  static async initializePickupOptions() {
    const dateInput = document.getElementById("pickupDate");
    if (dateInput) {
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      dateInput.min = today.toISOString().split("T")[0];
      dateInput.value = today.toISOString().split("T")[0];
    }

    await this.generateTimeSlots();
  }

  static async generateTimeSlots() {
    const timeSlotsContainer = document.getElementById("timeSlots");
    if (!timeSlotsContainer) return;

    // Generate time slots from 8 AM to 5 PM in 30-minute intervals
    const timeSlots = [];
    for (let hour = 8; hour <= 17; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, "0")}:${minute
          .toString()
          .padStart(2, "0")}`;
        const time = new Date(`1970-01-01T${timeString}`);
        const formattedTime = time.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        });
        timeSlots.push(formattedTime);
      }
    }

    timeSlotsContainer.innerHTML = timeSlots
      .map(
        (slot) => `
            <label class="time-slot">
                <input type="radio" name="pickupTime" value="${slot}" required>
                <span>${slot}</span>
            </label>
        `
      )
      .join("");
  }

  static async proceedToCheckout() {
    if (APP_STATE.cart.length === 0) {
      this.showError("Your cart is empty");
      return;
    }

    const pickupDate = document.getElementById("pickupDate")?.value;
    const pickupTime = document.querySelector(
      'input[name="pickupTime"]:checked'
    )?.value;

    if (!pickupDate || !pickupTime) {
      this.showError("Please select pickup date and time");
      return;
    }

    // Check lockout status before proceeding
    const lockoutStatus = await AuthManager.checkLockoutStatus();
    if (lockoutStatus.locked) {
      this.showError("Account temporarily locked. Please try again later.");
      return;
    }

    try {
      const orderData = {
        items: APP_STATE.cart,
        pickup_date: pickupDate,
        pickup_time: pickupTime,
        total_amount: this.calculateTotal(),
        user_id: APP_STATE.user?.id,
      };

      const response = await fetch(API_ENDPOINTS.PLACE_ORDER, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderData),
      });

      const result = await response.json();

      if (result.success) {
        this.showSuccess("Order placed successfully!");
        APP_STATE.cart = [];
        this.hideCartModal();
        this.updateCartDisplay();

        // Refresh current orders
        setTimeout(() => {
          OrderManager.fetchCurrentOrders();
        }, 1000);
      } else {
        throw new Error(result.message || "Failed to place order");
      }
    } catch (error) {
      console.error("Error placing order:", error);
      this.showError(error.message || "Failed to place order");
    }
  }

  static calculateTotal() {
    return APP_STATE.cart.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
  }

  static getCartItemCount() {
    return APP_STATE.cart.reduce((total, item) => total + item.quantity, 0);
  }
}

// Search & Filter Management
class SearchManager {
  static initSearch() {
    const searchInput = document.querySelector(".search-bar input");
    if (searchInput) {
      searchInput.addEventListener(
        "input",
        this.debounce(this.handleSearch.bind(this), 300)
      );
    }
  }

  static handleSearch(event) {
    const searchTerm = event.target.value.toLowerCase().trim();

    if (searchTerm.length === 0) {
      ProductManager.renderProducts(APP_STATE.menuItems);
      return;
    }

    const filteredProducts = APP_STATE.menuItems.filter(
      (product) =>
        product.name.toLowerCase().includes(searchTerm) ||
        (product.description &&
          product.description.toLowerCase().includes(searchTerm)) ||
        (product.category &&
          product.category.toLowerCase().includes(searchTerm))
    );

    ProductManager.renderProducts(filteredProducts);
  }

  static debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }
}

// Notification Management
class NotificationManager {
  static async checkNotifications() {
    // Implement notification checking logic
    const notificationBadge = document.querySelector(".notification-badge");
    if (notificationBadge) {
      // Example: Update badge count based on unread notifications
      // const response = await fetch('php/get_notifications.php');
      // const data = await response.json();
      // if (data.success) {
      //     notificationBadge.textContent = data.unread_count;
      // }
    }
  }

  static showNotification(message, type = "info") {
    // Create toast notification
    const toast = document.createElement("div");
    toast.className = `toast-notification toast-${type}`;
    toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${this.getNotificationIcon(type)}"></i>
                <span>${message}</span>
            </div>
            <button class="toast-close">&times;</button>
        `;

    document.body.appendChild(toast);

    // Auto remove after 5 seconds
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 5000);

    // Close button event
    toast.querySelector(".toast-close").addEventListener("click", () => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    });
  }

  static getNotificationIcon(type) {
    const icons = {
      success: "check-circle",
      error: "exclamation-circle",
      warning: "exclamation-triangle",
      info: "info-circle",
    };
    return icons[type] || "info-circle";
  }
}

// Utility Functions
class Utils {
  static showError(message) {
    console.error("Error:", message);
    NotificationManager.showNotification(message, "error");
  }

  static showSuccess(message) {
    console.log("Success:", message);
    NotificationManager.showNotification(message, "success");
  }

  static showWarning(message) {
    console.warn("Warning:", message);
    NotificationManager.showNotification(message, "warning");
  }

  static formatCurrency(amount) {
    return `₱${parseFloat(amount).toFixed(2)}`;
  }

  static formatDate(date) {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  static async sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Initialize Application
class App {
  static async initialize() {
    try {
      // Check authentication first
      const isAuthenticated = await AuthManager.checkAuthentication();
      if (!isAuthenticated) return;

      // Load user info
      await AuthManager.fetchUserInfo();

      // Load other data
      await Promise.all([
        ProductManager.fetchProducts(),
        ProductManager.fetchTodaysSpecials(),
        OrderManager.fetchCurrentOrders(),
      ]);

      this.initializeEventListeners();
      this.initializeDateDisplay();
      SearchManager.initSearch();
      NotificationManager.checkNotifications();

      console.log("Dashboard initialized successfully");
    } catch (error) {
      console.error("Failed to initialize dashboard:", error);
      Utils.showError("Failed to load dashboard data");
    }
  }

  static initializeEventListeners() {
    // Category filter
    const categoryFilter = document.querySelector(".category-filter select");
    if (categoryFilter) {
      categoryFilter.addEventListener("change", (e) => {
        ProductManager.filterProductsByCategory(e.target.value);
      });
    }

    // Quick actions
    document.querySelectorAll(".action-btn").forEach((button) => {
      button.addEventListener("click", function () {
        const action = this.querySelector("div").textContent;
        App.handleQuickAction(action);
      });
    });

    // Modal close events
    document.querySelector(".close-modal")?.addEventListener("click", () => {
      CartManager.hideCartModal();
    });

    window.addEventListener("click", (event) => {
      if (event.target === document.getElementById("cartModal")) {
        CartManager.hideCartModal();
      }
    });

    // Checkout button
    document.querySelector(".checkout-btn")?.addEventListener("click", () => {
      CartManager.proceedToCheckout();
    });

    // Logout button
    document.getElementById("btnlogout")?.addEventListener("click", (e) => {
      e.preventDefault();
      AuthManager.logout();
    });

    // Navigation links
    document.querySelectorAll(".nav-links a").forEach((link) => {
      link.addEventListener("click", (e) => {
        if (link.getAttribute("href") === "#") {
          e.preventDefault();
          Utils.showWarning("This feature is coming soon!");
        }
      });
    });
  }

  static handleQuickAction(action) {
    switch (action) {
      case "Browse Menu":
        document
          .querySelector(".card:last-child")
          .scrollIntoView({ behavior: "smooth" });
        break;
      case "Reorder":
        // Redirect to order history or implement reorder logic
        window.location.href = "order-history.html";
        break;
      case "My QR Code":
        Utils.showWarning("QR Code feature coming soon!");
        break;
    }
  }

  static initializeDateDisplay() {
    const dateDisplay = document.querySelector(".date-display");
    if (dateDisplay) {
      dateDisplay.innerHTML = `
                <i class="fas fa-calendar-alt"></i> ${Utils.formatDate(
                  new Date()
                )}
            `;
    }
  }
}

// Make classes available globally
window.AuthManager = AuthManager;
window.ProductManager = ProductManager;
window.OrderManager = OrderManager;
window.CartManager = CartManager;
window.SearchManager = SearchManager;
window.NotificationManager = NotificationManager;
window.Utils = Utils;
window.App = App;

// Initialize the app when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  App.initialize();
});

// Export for module usage (if needed)
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    AuthManager,
    ProductManager,
    OrderManager,
    CartManager,
    SearchManager,
    NotificationManager,
    Utils,
    App,
  };
}
