let allOrders = [];
async function loadClientOrders() {
  try {
    showLoader(true);
    const res = await fetch("php/getClientOrders.php", {
      method: "GET",
      credentials: "include",
    });

    if (!res.ok) {
      throw new Error("Network error: " + res.status);
    }

    const data = await res.json();

    console.log("=== DEBUG: Full API Response ===");
    console.log("Success:", data.success);
    console.log("Orders count:", data.orders ? data.orders.length : 0);

    if (data.orders && data.orders.length > 0) {
      console.log("First order structure:", data.orders[0]);
      console.log(
        "All transaction IDs:",
        data.orders.map((order) => ({
          order_id: order.order_id,
          transaction_id: order.transaction_id,
          has_transaction: !!order.transaction_id,
        }))
      );
    }

    if (data.debug) {
      console.log("Debug info:", data.debug);
    }
    console.log("=== END DEBUG ===");

    if (data.success) {
      allOrders = data.orders;
      renderOrders();
      updateOrderStats();
      setupSearch();
    } else {
      console.error("Error:", data.message);
      showMessage("Error loading orders: " + data.message, "error");
    }
  } catch (err) {
    console.error("Fetch error:", err);
    showMessage("Failed to load orders. Please try again.", "error");
  } finally {
    showLoader(false);
  }
}

function renderOrders() {
  console.log("Rendering orders:", allOrders); // Debug log
  // Render orders for each tab
  renderOrderCards("all", allOrders);
  renderOrderCards(
    "pending",
    allOrders.filter((order) => order.status === "pending")
  );
  renderOrderCards(
    "confirmed",
    allOrders.filter((order) => order.status === "confirmed")
  );
  renderOrderCards(
    "preparing",
    allOrders.filter((order) => order.status === "preparing")
  );
  renderOrderCards(
    "ready",
    allOrders.filter((order) => order.status === "ready")
  );
  renderOrderCards(
    "completed",
    allOrders.filter((order) => order.status === "completed")
  );
  renderOrderCards(
    "cancelled",
    allOrders.filter((order) => order.status === "cancelled")
  );
}

function renderOrderCards(tab, orders) {
  const container = document.querySelector(`#${tab}-orders .order-cards`);
  if (!container) {
    console.error(`Container not found for tab: ${tab}`);
    return;
  }

  container.innerHTML = "";

  if (orders.length === 0) {
    container.innerHTML = '<p class="no-orders">No orders found.</p>';
    return;
  }

  // Sort orders by creation date (newest first)
  orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  orders.forEach((order) => {
    const orderCard = document.createElement("div");
    orderCard.className = "order-card";

    const statusInfo = getStatusInfo(order.status);
    const pickupTime = formatTime(order.pickup_time);
    const orderDate = new Date(order.created_at).toLocaleDateString();
    const pickupDate = new Date(order.pickup_date).toLocaleDateString();

    // Use transaction_id as the primary identifier
    const orderId = order.transaction_id || order.order_id;
    const displayOrderId = order.transaction_id
      ? `TXN-${order.transaction_id}`
      : `#${order.order_id}`;

    // Handle multiple businesses in the same transaction
    const businessDisplay =
      order.unique_businesses && order.unique_businesses.length > 1
        ? `${order.unique_businesses[0]} + ${
            order.unique_businesses.length - 1
          } more`
        : order.business_name || "Restaurant";

    orderCard.innerHTML = `
            <div class="order-header">
                <div class="order-info">
                    <h3>${displayOrderId}</h3>
                    <p class="business-name">${businessDisplay}</p>
                    <p class="order-date">Ordered: ${orderDate}</p>
                    <p class="pickup-time">Pickup: ${pickupDate} at ${pickupTime}</p>
                </div>
                <div class="order-status status-${statusInfo.class}">${
      statusInfo.text
    }</div>
            </div>
            <div class="order-items">
                ${order.items
                  .slice(0, 3)
                  .map(
                    (item) => `
                    <div class="order-item">
                        <span class="item-name">${item.name} x${item.quantity}</span>
                        <span class="item-price">₱${item.item_total}</span>
                    </div>
                `
                  )
                  .join("")}
                ${
                  order.items.length > 3
                    ? `<div class="more-items">+${
                        order.items.length - 3
                      } more items</div>`
                    : ""
                }
                ${
                  order.unique_businesses && order.unique_businesses.length > 1
                    ? `
                    <div class="business-count">
                        <small>From ${order.unique_businesses.length} different restaurants</small>
                    </div>
                `
                    : ""
                }
            </div>
            <div class="order-footer">
                <div class="order-total">
                    <span>Total:</span>
                    <span>₱${order.total}</span>
                </div>
                <div class="order-actions">
                    <button class="action-btn view-details" data-id="${orderId}">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                    ${
                      order.status === "ready"
                        ? `
                        <button class="action-btn primary pickup" data-id="${orderId}">
                            <i class="fas fa-check"></i> Mark as Picked Up
                        </button>`
                        : ""
                    }
                    ${
                      order.status === "pending" || order.status === "confirmed"
                        ? `
                        <button class="action-btn danger cancel" data-id="${orderId}">
                            <i class="fas fa-times"></i> Cancel Order
                        </button>`
                        : ""
                    }
                </div>
            </div>
        `;
    container.appendChild(orderCard);
  });

  // Add event listeners
  attachEventListeners();
}

function getStatusInfo(status) {
  const statusMap = {
    pending: { class: "pending", text: "Pending" },
    confirmed: { class: "confirmed", text: "Confirmed" },
    preparing: { class: "preparing", text: "Preparing" },
    ready: { class: "ready", text: "Ready for Pickup" },
    completed: { class: "completed", text: "Completed" },
    cancelled: { class: "cancelled", text: "Cancelled" },
  };

  return statusMap[status] || statusMap["pending"];
}

function formatTime(timeString) {
  if (!timeString) return "N/A";
  const [hours, minutes] = timeString.split(":");
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;
  return `${formattedHour}:${minutes} ${ampm}`;
}

function updateOrderStats() {
  const totalOrdersCount = allOrders.length;
  const activeOrdersCount = allOrders.filter((order) =>
    ["pending", "confirmed", "preparing", "ready"].includes(order.status)
  ).length;
  const pendingOrdersCount = allOrders.filter(
    (order) => order.status === "pending"
  ).length;

  // Update stats in the UI
  document.getElementById("totalOrders").textContent = totalOrdersCount;
  document.getElementById("activeOrders").textContent = activeOrdersCount;
  document.getElementById("pendingOrders").textContent = pendingOrdersCount;
}

function setupSearch() {
  const searchInput = document.getElementById("searchOrders");
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      const searchTerm = this.value.toLowerCase().trim();
      filterOrders(searchTerm);
    });
  }
}

function filterOrders(searchTerm) {
  if (!searchTerm) {
    renderOrders();
    return;
  }

  const filteredOrders = allOrders.filter(
    (order) =>
      (order.transaction_id &&
        order.transaction_id.toString().toLowerCase().includes(searchTerm)) ||
      (order.order_id &&
        order.order_id.toString().toLowerCase().includes(searchTerm)) ||
      order.business_name?.toLowerCase().includes(searchTerm) ||
      order.items.some((item) =>
        item.name.toLowerCase().includes(searchTerm)
      ) ||
      order.total.toString().includes(searchTerm)
  );

  // Update all tabs with filtered results
  renderOrderCards("all", filteredOrders);
  renderOrderCards(
    "pending",
    filteredOrders.filter((order) => order.status === "pending")
  );
  renderOrderCards(
    "confirmed",
    filteredOrders.filter((order) => order.status === "confirmed")
  );
  renderOrderCards(
    "preparing",
    filteredOrders.filter((order) => order.status === "preparing")
  );
  renderOrderCards(
    "ready",
    filteredOrders.filter((order) => order.status === "ready")
  );
  renderOrderCards(
    "completed",
    filteredOrders.filter((order) => order.status === "completed")
  );
  renderOrderCards(
    "cancelled",
    filteredOrders.filter((order) => order.status === "cancelled")
  );
}

function attachEventListeners() {
  // View details buttons
  document.querySelectorAll(".view-details").forEach((button) => {
    button.addEventListener("click", function () {
      const orderId = this.getAttribute("data-id");
      console.log("View details clicked for order:", orderId); // Debug log
      showOrderDetails(orderId);
    });
  });

  // Pickup buttons
  document.querySelectorAll(".pickup").forEach((button) => {
    button.addEventListener("click", function () {
      const orderId = this.getAttribute("data-id");
      console.log("Pickup clicked for order:", orderId); // Debug log
      showConfirmPickupModal(orderId);
    });
  });

  // Cancel buttons
  document.querySelectorAll(".cancel").forEach((button) => {
    button.addEventListener("click", function () {
      const orderId = this.getAttribute("data-id");
      console.log("Cancel clicked for order:", orderId); // Debug log
      showConfirmCancelModal(orderId);
    });
  });
}

async function showOrderDetails(orderId) {
  console.log("Showing details for order:", orderId);
  console.log("Available orders:", allOrders);

  try {
    // Try to find order by transaction_id or order_id
    const order = allOrders.find(
      (o) => o.transaction_id == orderId || o.order_id == orderId
    );

    if (!order) {
      console.error("Order not found. Looking for:", orderId);
      showMessage("Order not found! Please refresh the page.", "error");
      return;
    }

    const modalBody = document.querySelector("#orderModal .order-details");
    const statusInfo = getStatusInfo(order.status);
    const pickupTime = formatTime(order.pickup_time);
    const orderDate = new Date(order.created_at).toLocaleDateString();
    const pickupDate = new Date(order.pickup_date).toLocaleDateString();

    // Use transaction_id as the primary display ID
    const displayOrderId = order.transaction_id
      ? `TXN-${order.transaction_id}`
      : `#${order.order_id}`;

    // Group items by business for better display
    const itemsByBusiness = {};
    order.items.forEach((item) => {
      const business = item.business_name || "Restaurant";
      if (!itemsByBusiness[business]) {
        itemsByBusiness[business] = [];
      }
      itemsByBusiness[business].push(item);
    });

    modalBody.innerHTML = `
            <div class="order-summary">
                <div class="detail-row">
                    <span>Transaction ID:</span>
                    <span>${displayOrderId}</span>
                </div>
                ${
                  order.order_id
                    ? `
                <div class="detail-row">
                    <span>Order ID:</span>
                    <span>#${order.order_id}</span>
                </div>
                `
                    : ""
                }
                <div class="detail-row">
                    <span>Order Date:</span>
                    <span>${orderDate}</span>
                </div>
                <div class="detail-row">
                    <span>Pickup Date:</span>
                    <span>${pickupDate}</span>
                </div>
                <div class="detail-row">
                    <span>Pickup Time:</span>
                    <span>${pickupTime}</span>
                </div>
                <div class="detail-row">
                    <span>Status:</span>
                    <span class="status-${statusInfo.class}">${
      statusInfo.text
    }</span>
                </div>
                <div class="detail-row">
                    <span>Payment Method:</span>
                    <span>Cash on Delivery</span>
                </div>
            </div>
            <div class="order-items-details">
                <h4>Order Items (${order.items.length} items from ${
      Object.keys(itemsByBusiness).length
    } restaurants)</h4>
                ${Object.entries(itemsByBusiness)
                  .map(
                    ([business, items]) => `
                    <div class="business-section">
                        <h5>${business}</h5>
                        ${items
                          .map(
                            (item) => `
                            <div class="item-detail">
                                <div class="item-info">
                                    <span class="item-name">${item.name}</span>
                                    <span class="item-quantity">x${item.quantity}</span>
                                </div>
                                <div class="item-pricing">
                                    <span class="item-price">₱${item.price} each</span>
                                    <span class="item-total">₱${item.item_total}</span>
                                </div>
                            </div>
                        `
                          )
                          .join("")}
                    </div>
                `
                  )
                  .join("")}
            </div>
            <div class="order-total-detail">
                <span>Total Amount:</span>
                <span>₱${order.total}</span>
            </div>
            ${
              order.status === "pending" || order.status === "confirmed"
                ? `
            <div class="modal-actions">
                <button class="action-btn danger cancel-order-modal" data-id="${
                  order.transaction_id || order.order_id
                }">
                    <i class="fas fa-times"></i> Cancel This Order
                </button>
            </div>
            `
                : ""
            }
            ${
              order.status === "ready"
                ? `
            <div class="modal-actions">
                <button class="action-btn primary pickup-order-modal" data-id="${
                  order.transaction_id || order.order_id
                }">
                    <i class="fas fa-check"></i> Mark as Picked Up
                </button>
            </div>
            `
                : ""
            }
        `;

    document.getElementById("orderModal").style.display = "flex";

    // Add event listeners for modal actions
    const cancelBtn = document.querySelector(".cancel-order-modal");
    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () {
        const orderId = this.getAttribute("data-id");
        document.getElementById("orderModal").style.display = "none";
        showConfirmCancelModal(orderId);
      });
    }

    const pickupBtn = document.querySelector(".pickup-order-modal");
    if (pickupBtn) {
      pickupBtn.addEventListener("click", function () {
        const orderId = this.getAttribute("data-id");
        document.getElementById("orderModal").style.display = "none";
        showConfirmPickupModal(orderId);
      });
    }
  } catch (error) {
    console.error("Error showing order details:", error);
    showMessage("Failed to load order details", "error");
  }
}

// Show confirmation modal for pickup
function showConfirmPickupModal(orderId) {
  console.log("Confirm pickup for order:", orderId); // Debug log

  // Try to find order by transaction_id or order_id
  const order = allOrders.find(
    (o) => o.transaction_id == orderId || o.order_id == orderId
  );
  if (!order) {
    showMessage("Order not found!", "error");
    return;
  }

  const modal = document.getElementById("confirmModal");
  const modalContent = document.querySelector(
    "#confirmModal .confirm-modal-content"
  );
  const displayOrderId = order.transaction_id
    ? `TXN-${order.transaction_id}`
    : `#${order.order_id}`;

  modalContent.innerHTML = `
    <div class="confirm-header">
      <i class="fas fa-check-circle"></i>
      <h3>Confirm Pickup</h3>
    </div>
    <div class="confirm-body">
      <p>Are you sure you want to mark <strong>${displayOrderId}</strong> as picked up?</p>
      <p class="confirm-details">This action cannot be undone.</p>
    </div>
    <div class="confirm-actions">
      <button class="confirm-btn confirm-primary" id="confirmPickup">
        <i class="fas fa-check"></i> Yes, Mark as Picked Up
      </button>
      <button class="confirm-btn confirm-secondary" id="cancelPickup">
        <i class="fas fa-times"></i> No, Keep as Ready
      </button>
    </div>
  `;

  modal.style.display = "flex";

  // Add event listeners
  document.getElementById("confirmPickup").addEventListener("click", () => {
    modal.style.display = "none";
    markAsPickedUp(orderId);
  });

  document.getElementById("cancelPickup").addEventListener("click", () => {
    modal.style.display = "none";
  });
}

// Show confirmation modal for cancellation
function showConfirmCancelModal(orderId) {
  console.log("Confirm cancel for order:", orderId); // Debug log

  // Try to find order by transaction_id or order_id
  const order = allOrders.find(
    (o) => o.transaction_id == orderId || o.order_id == orderId
  );
  if (!order) {
    showMessage("Order not found!", "error");
    return;
  }

  const modal = document.getElementById("confirmModal");
  const modalContent = document.querySelector(
    "#confirmModal .confirm-modal-content"
  );
  const displayOrderId = order.transaction_id
    ? `TXN-${order.transaction_id}`
    : `#${order.order_id}`;

  modalContent.innerHTML = `
    <div class="confirm-header danger">
      <i class="fas fa-exclamation-triangle"></i>
      <h3>Cancel Order</h3>
    </div>
    <div class="confirm-body">
      <p>Are you sure you want to cancel <strong>${displayOrderId}</strong>?</p>
      <p class="confirm-details">This action cannot be undone and your order will be cancelled immediately.</p>
    </div>
    <div class="confirm-actions">
      <button class="confirm-btn confirm-danger" id="confirmCancel">
        <i class="fas fa-times"></i> Yes, Cancel Order
      </button>
      <button class="confirm-btn confirm-secondary" id="keepOrder">
        <i class="fas fa-shopping-cart"></i> No, Keep Order
      </button>
    </div>
  `;

  modal.style.display = "flex";

  // Add event listeners
  document.getElementById("confirmCancel").addEventListener("click", () => {
    modal.style.display = "none";
    cancelOrder(orderId);
  });

  document.getElementById("keepOrder").addEventListener("click", () => {
    modal.style.display = "none";
  });
}

async function markAsPickedUp(orderId) {
  console.log("Marking as picked up:", orderId); // Debug log

  try {
    showLoader(true);
    const res = await fetch("php/updateOrderStatus.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        order_id: orderId,
        status: "completed",
        notes: "Order picked up by customer",
      }),
      credentials: "include",
    });

    const data = await res.json();
    console.log("Pickup response:", data); // Debug log

    if (data.success) {
      showMessage("Order marked as picked up!", "success");
      // Reload orders to reflect the change
      await loadClientOrders();
    } else {
      showMessage("Error updating order: " + data.message, "error");
    }
  } catch (error) {
    console.error("Error updating order:", error);
    showMessage("Failed to update order. Please try again.", "error");
  } finally {
    showLoader(false);
  }
}

async function cancelOrder(orderId) {
  console.log("Cancelling order:", orderId); // Debug log

  try {
    showLoader(true);
    const res = await fetch("php/updateOrderStatus.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        order_id: orderId,
        status: "cancelled",
        notes: "Cancelled by customer",
      }),
      credentials: "include",
    });

    const data = await res.json();
    console.log("Cancel response:", data); // Debug log

    if (data.success) {
      showMessage("Order cancelled successfully!", "success");
      // Reload orders to reflect the change
      await loadClientOrders();
    } else {
      console.log("Cancel error details:", data);
      let errorMsg = data.message;
      if (data.debug) {
        errorMsg += " (Check console for details)";
        console.log("Debug info:", data.debug);
      }
      showMessage("Error cancelling order: " + errorMsg, "error");
    }
  } catch (error) {
    console.error("Error cancelling order:", error);
    showMessage("Failed to cancel order. Please try again.", "error");
  } finally {
    showLoader(false);
  }
}

function showMessage(message, type) {
  // Remove any existing messages first
  const existingMessages = document.querySelectorAll(".message");
  existingMessages.forEach((msg) => msg.remove());

  const messageEl = document.createElement("div");
  messageEl.className = `message ${type}`;
  messageEl.textContent = message;
  messageEl.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 5px;
        color: white;
        z-index: 10000;
        background-color: ${type === "success" ? "#4CAF50" : "#f44336"};
        font-family: Arial, sans-serif;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    `;

  document.body.appendChild(messageEl);

  setTimeout(() => {
    if (messageEl.parentNode) {
      messageEl.parentNode.removeChild(messageEl);
    }
  }, 3000);
}

function showLoader(show) {
  let loader = document.getElementById("loadingSpinner");

  if (show) {
    if (!loader) {
      loader = document.createElement("div");
      loader.id = "loadingSpinner";
      loader.innerHTML = `
        <div class="spinner-overlay">
          <div class="spinner"></div>
          <p>Loading...</p>
        </div>
      `;
      document.body.appendChild(loader);
    }
    loader.style.display = "flex";
  } else {
    if (loader) {
      loader.style.display = "none";
    }
  }
}

// Initialize everything when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  console.log("DOM loaded, initializing client orders...");

  // Load client orders
  loadClientOrders();

  // Tab functionality
  document.querySelectorAll(".tab-btn").forEach((button) => {
    button.addEventListener("click", function () {
      document
        .querySelectorAll(".tab-btn")
        .forEach((btn) => btn.classList.remove("active"));
      this.classList.add("active");

      const tab = this.getAttribute("data-tab");
      document
        .querySelectorAll(".orders-section")
        .forEach((section) => section.classList.remove("active"));
      document.getElementById(`${tab}-orders`).classList.add("active");
    });
  });

  // Close modals when clicking X
  document.querySelectorAll(".close-modal").forEach((btn) => {
    btn.addEventListener("click", function () {
      this.closest(".modal").style.display = "none";
    });
  });

  // Close modals when clicking outside
  window.addEventListener("click", function (event) {
    if (event.target.classList.contains("modal")) {
      event.target.style.display = "none";
    }
  });

  // Logout functionality
  const logoutBtn = document.getElementById("btnlogout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = "index.html";
    });
  }
});
