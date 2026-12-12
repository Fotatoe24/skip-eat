let menuItems = [];
let cart = JSON.parse(localStorage.getItem("cart")) || [];
let selectedProduct = null;
let selectedQuantity = 1;

// Initialize page
document.addEventListener("DOMContentLoaded", function () {
  loadMenuItems();
  setupEventListeners();
  initializeDateAndTime();
  renderCart();
});

// Fetch products from PHP
async function loadMenuItems() {
  try {
    const res = await fetch("php/getProducts.php");
    const data = await res.json();
    if (data.success) {
      menuItems = data.products;
      renderMenuItems();
    } else {
      console.error(data.message || "Failed to fetch products");
    }
  } catch (err) {
    console.error("Fetch error:", err);
  }
}

// Display current date
function displayCurrentDate() {
  const currentDate = new Date();
  const options = { year: "numeric", month: "long", day: "numeric" };
  document.getElementById("currentDate").textContent =
    currentDate.toLocaleDateString("en-US", options);
}

// Render menu items
function renderMenuItems(category = "all") {
  const menuGrid = document.querySelector(".menu-grid");
  if (!menuGrid) return;

  menuGrid.innerHTML = "";

  const filteredItems =
    category === "all"
      ? menuItems
      : menuItems.filter((item) => item.category === category);

  filteredItems.forEach((item) => {
    const menuItem = document.createElement("div");
    menuItem.className = "menu-item-card";
    menuItem.innerHTML = `
            <div class="menu-item-image">
                <img src="${item.image}" alt="${item.name}">
                ${
                  item.stock < 10
                    ? '<span class="low-stock-badge">Low Stock</span>'
                    : ""
                }
            </div>
            <div class="menu-item-info">
                <h3>${item.name}</h3>
                <p class="business-name">${item.business}</p>
                <p>${item.description}</p>
                <div class="menu-item-footer">
                    <div class="price">₱${item.price}</div>
                    <div class="stock">${item.quantity} left</div>
                </div>
                <button class="add-to-cart-btn" data-id="${item.id}">
                    <i class="fas fa-plus"></i> Add to Cart
                </button>
            </div>
        `;
    menuGrid.appendChild(menuItem);
  });

  // Add event listeners to Add to Cart buttons
  document.querySelectorAll(".add-to-cart-btn").forEach((button) => {
    button.addEventListener("click", function () {
      const itemId = parseInt(this.getAttribute("data-id"));
      const item = menuItems.find((i) => i.id === itemId);
      if (item) {
        openAddToCartModal(
          item.id,
          item.name,
          item.price,
          item.image,
          item.business
        );
      }
    });
  });
}

// Initialize date and time inputs with constraints
function initializeDateAndTime() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const todayStr = `${yyyy}-${mm}-${dd}`;

  // Calculate max date (1 week from today)
  const maxDate = new Date(today);
  maxDate.setDate(today.getDate() + 7);
  const maxYear = maxDate.getFullYear();
  const maxMonth = String(maxDate.getMonth() + 1).padStart(2, "0");
  const maxDay = String(maxDate.getDate()).padStart(2, "0");
  const maxDateStr = `${maxYear}-${maxMonth}-${maxDay}`;

  const dateInput = document.getElementById("pickup-date");
  if (dateInput) {
    dateInput.value = todayStr;
    dateInput.min = todayStr;
    dateInput.max = maxDateStr;
  }

  const timeInput = document.getElementById("pickup-time");
  if (timeInput) {
    // Set time constraints (7 AM to 5 PM)
    timeInput.min = "07:00";
    timeInput.max = "17:00";
    timeInput.step = "1800"; // 30-minute intervals

    // Set default time to 7:00 AM or next available slot
    const currentHours = today.getHours();
    const currentMinutes = today.getMinutes();

    let defaultHours = 7;
    let defaultMinutes = 0;

    // If current time is within business hours, set to next 30-minute interval
    if (currentHours >= 7 && currentHours < 17) {
      defaultHours = currentHours;
      defaultMinutes = currentMinutes < 30 ? 30 : 0;
      if (defaultMinutes === 0) defaultHours++;

      // If we've gone past 5 PM, set to 7 AM next day
      if (defaultHours >= 17) {
        defaultHours = 7;
        defaultMinutes = 0;
      }
    }

    timeInput.value = `${String(defaultHours).padStart(2, "0")}:${String(
      defaultMinutes
    ).padStart(2, "0")}`;
  }

  displayCurrentDate();
}

// Validate date and time selection
function validateDateTime(date, time) {
  const selectedDate = new Date(date);
  const today = new Date();
  const maxDate = new Date(today);
  maxDate.setDate(today.getDate() + 7);

  // Reset time part for date comparison
  today.setHours(0, 0, 0, 0);
  selectedDate.setHours(0, 0, 0, 0);
  maxDate.setHours(0, 0, 0, 0);

  // Check if date is within 1 week range
  if (selectedDate < today || selectedDate > maxDate) {
    return false;
  }

  // Check if time is within business hours (7 AM - 5 PM)
  const [hours, minutes] = time.split(":").map(Number);
  if (hours < 7 || hours > 17 || (hours === 17 && minutes > 0)) {
    return false;
  }

  return true;
}

// Setup real-time validation for date and time inputs
function setupDateTimeValidation() {
  const dateInput = document.getElementById("pickup-date");
  const timeInput = document.getElementById("pickup-time");

  if (dateInput) {
    dateInput.addEventListener("change", function () {
      const time = timeInput?.value || "07:00";
      if (!validateDateTime(this.value, time)) {
        showToast("Please select a date within the next 7 days.");
        // Reset to today's date if invalid
        const today = new Date().toISOString().split("T")[0];
        this.value = today;
      }
    });
  }

  if (timeInput) {
    timeInput.addEventListener("change", function () {
      const date = dateInput?.value || new Date().toISOString().split("T")[0];
      if (!validateDateTime(date, this.value)) {
        showToast("Please select a time between 7 AM and 5 PM. ");
        // Reset to 7:00 AM if invalid
        this.value = "07:00";
      }
    });
  }
}

function addToCart(item) {
  const existingItem = cart.find(
    (i) =>
      i.id === item.id &&
      i.pickupDate === item.pickupDate &&
      i.pickupTime === item.pickupTime
  );

  if (existingItem) {
    existingItem.quantity += item.quantity;
  } else {
    cart.push(item);
  }

  localStorage.setItem("cart", JSON.stringify(cart));
  renderCart();
}

// Filter buttons functionality
function setupFilterButtons() {
  document.querySelectorAll(".filter-btn").forEach((button) => {
    button.addEventListener("click", function () {
      document
        .querySelectorAll(".filter-btn")
        .forEach((btn) => btn.classList.remove("active"));
      this.classList.add("active");
      const category = this.getAttribute("data-category");
      renderMenuItems(category);
    });
  });
}

// Cart functions
function openCart() {
  document.getElementById("cartPanel").classList.add("active");
}

function closeCart() {
  document.getElementById("cartPanel").classList.remove("active");
}

// Modal functions
function openAddToCartModal(
  productId,
  productName,
  productPrice,
  productImage,
  productBusiness
) {
  selectedProduct = {
    id: productId,
    name: productName,
    price: parseFloat(productPrice),
    image: productImage,
    business: productBusiness,
  };
  selectedQuantity = 1;

  document.getElementById("modal-product-info").innerHTML = `
        <h4>${productName}</h4>
        <p>Price: ₱${productPrice}</p>
    `;
  document.getElementById("quantity").innerText = selectedQuantity;

  // Reset date and time to valid defaults
  initializeDateAndTime();

  document.getElementById("addToCartModal").style.display = "flex";
}

function closeAddToCartModal() {
  document.getElementById("addToCartModal").style.display = "none";
  document.getElementById("confirmAddToCart").removeAttribute("data-edit");
}

// Change quantity
function changeQuantity(change) {
  selectedQuantity = Math.max(1, selectedQuantity + change);
  document.getElementById("quantity").innerText = selectedQuantity;
}

function renderCart() {
  const cartContainer = document.querySelector(".cart-items");
  const cartTotal = document.querySelector(".cart-total");

  if (!cartContainer) return;

  cartContainer.innerHTML = "";

  if (cart.length === 0) {
    cartContainer.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
    if (cartTotal) {
      cartTotal.innerHTML = "<span>Total</span><span>₱0</span>";
    }
    return;
  }

  cart.forEach((item, index) => {
    const itemElement = document.createElement("div");
    itemElement.className = "cart-item";
    itemElement.innerHTML = `
            <div class="cart-item-image">
                <img src="${item.image}" alt="${item.name}">
            </div>
            <div class="cart-item-details">
                <h4>${item.name}</h4>
                <p>Qty: ${item.quantity}</p>
                <p>Pickup: ${item.pickupDate} at ${item.pickupTime}</p>
                <p class="item-total">₱${(item.price * item.quantity).toFixed(
                  2
                )}</p>
                <div class="cart-actions">
                    <button class="edit-item" data-index="${index}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="delete-item" data-index="${index}">
                        <i class="fas fa-trash"></i> Remove
                    </button>
                </div>
            </div>
        `;
    cartContainer.appendChild(itemElement);
  });

  // Update total
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (cartTotal) {
    cartTotal.innerHTML = `<span>Total</span><span>₱${total.toFixed(2)}</span>`;
  }

  // Attach event listeners for edit/delete
  document.querySelectorAll(".delete-item").forEach((btn) => {
    btn.addEventListener("click", function () {
      const index = parseInt(this.getAttribute("data-index"));
      cart.splice(index, 1);
      localStorage.setItem("cart", JSON.stringify(cart));
      renderCart();
    });
  });

  document.querySelectorAll(".edit-item").forEach((btn) => {
    btn.addEventListener("click", function () {
      const index = parseInt(this.getAttribute("data-index"));
      editCartItem(index);
    });
  });
}

function editCartItem(index) {
  const item = cart[index];
  selectedProduct = {
    id: item.id,
    name: item.name,
    price: item.price,
    image: item.image,
    business: item.business,
  };
  selectedQuantity = item.quantity;

  document.getElementById("modal-product-info").innerHTML = `
        <h4>${item.name}</h4>
        <p>Price: ₱${item.price}</p>
    `;
  document.getElementById("quantity").innerText = selectedQuantity;

  // Set the pickup date and time from the item being edited
  document.getElementById("pickup-date").value = item.pickupDate;
  document.getElementById("pickup-time").value = item.pickupTime;

  document.getElementById("confirmAddToCart").setAttribute("data-edit", index);
  document.getElementById("addToCartModal").style.display = "flex";
}

// Checkout functionality
function setupCheckoutModal() {
  const checkoutModal = document.getElementById("checkoutModal");
  const closeCheckoutModal = document.querySelector(".close-checkout-modal");
  const checkoutBtn = document.getElementById("checkout-btn");
  const backToCartBtn = document.getElementById("back-to-cart");
  const confirmOrderBtn = document.getElementById("confirm-order");
  const paymentOptions = document.querySelectorAll(".payment-option");
  const processingOverlay = document.getElementById("processing-overlay");

  if (!checkoutBtn) return;

  // Open checkout modal
  checkoutBtn.addEventListener("click", function () {
    if (cart.length > 0) {
      updateCheckoutSummary();
      checkoutModal.style.display = "flex";
      // Reset payment selection
      paymentOptions.forEach((opt) => opt.classList.remove("selected"));
      document
        .querySelectorAll('input[name="payment-method"]')
        .forEach((radio) => (radio.checked = false));
      document
        .querySelectorAll(".payment-details")
        .forEach((detail) => detail.classList.remove("active"));
      if (confirmOrderBtn) {
        confirmOrderBtn.disabled = true;
      }
    } else {
      showToast("Your cart is empty!");
    }
  });

  // Close checkout modal
  if (closeCheckoutModal) {
    closeCheckoutModal.addEventListener("click", function () {
      checkoutModal.style.display = "none";
    });
  }

  // Back to cart button
  if (backToCartBtn) {
    backToCartBtn.addEventListener("click", function () {
      checkoutModal.style.display = "none";
      openCart();
    });
  }

  // Payment method selection
  paymentOptions.forEach((option) => {
    option.addEventListener("click", function () {
      paymentOptions.forEach((opt) => opt.classList.remove("selected"));
      this.classList.add("selected");

      const radio = this.querySelector('input[type="radio"]');
      radio.checked = true;

      document
        .querySelectorAll(".payment-details")
        .forEach((detail) => detail.classList.remove("active"));

      const method = this.getAttribute("data-method");
      if (method !== "cash") {
        const detailsElement = document.getElementById(`${method}-details`);
        if (detailsElement) {
          detailsElement.classList.add("active");
        }
      }

      if (confirmOrderBtn) {
        confirmOrderBtn.disabled = false;
      }
    });
  });

  // Confirm order
  if (confirmOrderBtn) {
    confirmOrderBtn.addEventListener("click", async function () {
      const selectedPayment = document.querySelector(
        'input[name="payment-method"]:checked'
      );

      if (!selectedPayment) {
        showToast("Please select a payment method");
        return;
      }

      if (processingOverlay) processingOverlay.style.display = "flex";

      const success = await processOrder(selectedPayment.value);

      if (processingOverlay) processingOverlay.style.display = "none";

      if (success) {
        checkoutModal.style.display = "none";
        closeCart();
        showToast("Order placed successfully!", "success");
        clearCart();
        renderCart();
      } else {
        showToast("Failed to place order. Please try again.", "error");
      }
    });
  }
}

function updateCheckoutSummary() {
  const checkoutItems = document.getElementById("checkout-items");
  const checkoutTotal = document.getElementById("checkout-total");

  if (!checkoutItems || !checkoutTotal) return;

  checkoutItems.innerHTML = "";
  let total = 0;

  cart.forEach((item) => {
    const itemElement = document.createElement("div");
    itemElement.className = "order-item";
    itemElement.innerHTML = `
            <span>${item.name} x${item.quantity}</span>
            <span>₱${(item.price * item.quantity).toFixed(2)}</span>
        `;
    checkoutItems.appendChild(itemElement);
    total += item.price * item.quantity;
  });

  checkoutTotal.textContent = `₱${total.toFixed(2)}`;
}

async function processOrder(paymentMethod) {
  if (!cart || cart.length === 0) {
    console.error("Cart is empty!");
    return false;
  }

  const orderID = generateOrderID();
  const transactionId = generateTransactionId(paymentMethod);

  // Create the exact structure that PHP expects
  const orderData = {
    orderID: orderID,
    paymentMethod: paymentMethod,
    transactionId: transactionId || "",
    items: cart.map((item) => ({
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      pickupDate: item.pickupDate,
      pickupTime: item.pickupTime,
      business: item.businessName || item.business || "",
    })),
    total: getCartTotal(),
  };

  console.log("Sending order data:", orderData);

  try {
    const res = await fetch("php/checkout.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ order: orderData }),
    });

    const data = await res.json();
    console.log("Server response:", data);

    if (data.success) {
      console.log("Order saved successfully:", data);
      return true;
    } else {
      console.error("Failed to save order:", data.message);
      return false;
    }
  } catch (err) {
    console.error("Checkout error:", err);
    return false;
  }
}

// Generate transaction IDs
function generateTransactionId(paymentMethod) {
  const now = new Date();
  const timestamp = now.getTime();
  const random = Math.floor(100000 + Math.random() * 900000);

  switch (paymentMethod) {
    case "card":
      return `CARD${timestamp}${random}`;
    case "paypal":
      return `PAYPAL${timestamp}${random}`;
    default:
      return `TX${timestamp}${random}`;
  }
}

// Helper functions
function getCartTotal() {
  return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function clearCart() {
  cart = [];
  localStorage.removeItem("cart");
  console.log("Cart cleared from localStorage");
}

function generateOrderID() {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hour = String(now.getHours()).padStart(2, "0");
  const minute = String(now.getMinutes()).padStart(2, "0");
  const second = String(now.getSeconds()).padStart(2, "0");

  const random = Math.floor(1000 + Math.random() * 9000);

  return `ORD${year}${month}${day}${hour}${minute}${second}-${random}`;
}

function showToast(message, type = "default") {
  const toast = document.getElementById("toast");
  const toastIcon = document.getElementById("toast-icon");
  const toastMessage = document.getElementById("toast-message");

  toastMessage.textContent = message;

  switch (type) {
    case "success":
      toastIcon.textContent = "✅";
      toast.className = "toast success visible";
      break;
    case "error":
      toastIcon.textContent = "❌";
      toast.className = "toast error visible";
      break;
    default:
      toastIcon.textContent = "ℹ️";
      toast.className = "toast visible";
  }

  setTimeout(() => {
    toast.className = "toast";
  }, 3000);
}

// Setup all event listeners
function setupEventListeners() {
  // Cart events
  document.querySelector(".close-cart")?.addEventListener("click", closeCart);

  // Modal events
  document
    .querySelector(".close-modal")
    ?.addEventListener("click", closeAddToCartModal);

  // Add to cart confirmation with validation
  document
    .getElementById("confirmAddToCart")
    ?.addEventListener("click", function (e) {
      const date = document.getElementById("pickup-date")?.value;
      const time = document.getElementById("pickup-time")?.value;

      if (!date || !time) {
        showToast("Please select a pickup date and time.");
        return;
      }

      // Validate date and time
      if (!validateDateTime(date, time)) {
        showToast(
          "Please select a pickup date within the next 7 days and time between 7 AM and 5 PM."
        );
        return;
      }

      const index = this.getAttribute("data-edit");
      const cartItem = {
        ...selectedProduct,
        quantity: selectedQuantity,
        pickupDate: date,
        pickupTime: time,
        businessName: selectedProduct.business,
      };

      if (index !== null && index !== undefined) {
        cart[parseInt(index)] = cartItem;
        this.removeAttribute("data-edit");
      } else {
        addToCart(cartItem);
      }

      localStorage.setItem("cart", JSON.stringify(cart));
      renderCart();
      closeAddToCartModal();
      openCart();
    });

  // Filter buttons
  setupFilterButtons();

  // Checkout modal
  setupCheckoutModal();

  // Date and time validation
  setupDateTimeValidation();
}

// Auto-refresh (optional)
function reloadAll() {
  loadMenuItems();
  renderCart();
}

// Uncomment the line below if you want auto-refresh every 3 seconds
setInterval(reloadAll, 3000);
