let allOrders = [];

async function loadOrders() {
  try {
    const res = await fetch("php/getOwnerOrders.php", {
      method: "GET",
      credentials: "include",
    });

    if (!res.ok) {
      throw new Error("Network error: " + res.status);
    }

    const data = await res.json();

    if (data.success) {
      allOrders = data.orders;
      renderOrders(allOrders);
    } else {
      console.error("Error:", data.message);
      showMessage("Error loading orders: " + data.message, "error");
    }
  } catch (err) {
    console.error("Fetch error:", err);
    showMessage("Failed to load orders. Please try again.", "error");
  }
}

function renderOrders(orders) {
  const tbody = document.querySelector(".orders-table tbody");
  if (!tbody) {
    console.error("Orders table body not found!");
    return;
  }

  tbody.innerHTML = "";

  if (orders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; padding: 20px;">
          No orders found.
        </td>
      </tr>
    `;
    return;
  }

  orders.forEach((order) => {
    const row = document.createElement("tr");
    const pickupTime = formatTime(order.pickup_time);
    const pickupDate = new Date(order.pickup_date).toLocaleDateString();
    const status = getOrderStatus(order);

    row.innerHTML = `
      <td>#${order.transaction_id}</td>
      <td>
        <strong>${order.customer_name}</strong><br>
        <small>${order.customer_email}</small>
      </td>
      <td>
        ${order.items || "No items"}<br>
        <small>${order.item_count || 0} item(s)</small>
      </td>
      <td>₱${order.total || 0}</td>
      <td>
        ${pickupDate}<br>
        <small>${pickupTime}</small>
      </td>
      <td><span class="payment-badge cod">COD</span></td>
      <td><span class="status-badge ${status.class}">${status.text}</span></td>
      <td>
        <button class="btn-small view" data-order-id="${order.order_id}">
          <i class="fas fa-eye"></i> View
        </button>
        <button class="btn-small update-status" data-order-id="${
          order.order_id
        }">
          <i class="fas fa-edit"></i> Update
        </button>
      </td>
    `;

    tbody.appendChild(row);
  });

  // Setup event delegation for all buttons
  setupEventDelegation();
}

// Event delegation for dynamically created buttons
function setupEventDelegation() {
  const tbody = document.querySelector(".orders-table tbody");
  if (!tbody) return;

  // Remove existing event listeners to prevent duplicates
  tbody.removeEventListener("click", handleTableClick);

  // Add event listener to table body
  tbody.addEventListener("click", handleTableClick);
}

function handleTableClick(event) {
  const target = event.target;

  // Find the closest button element (handles clicks on button text/icons)
  const button = target.closest(".btn-small");

  if (!button) return;

  const orderId = button.dataset.orderId;

  if (button.classList.contains("view")) {
    viewOrderDetails(orderId);
  } else if (button.classList.contains("update-status")) {
    updateOrderStatus(orderId);
  }
}

function getOrderStatus(order) {
  // Use actual status from database instead of random
  const status = order.status || "pending";

  const statusMap = {
    pending: { class: "pending", text: "Pending" },
    confirmed: { class: "confirmed", text: "Confirmed" },
    preparing: { class: "preparing", text: "Preparing" },
    ready: { class: "ready", text: "Ready" },
    completed: { class: "completed", text: "Completed" },
    cancelled: { class: "cancelled", text: "Cancelled" },
  };

  return statusMap[status] || statusMap["pending"];
}

// Update showOrderModal function to show transaction ID
function showOrderModal(order) {
  const modal = document.getElementById("orderModal");
  if (!modal) {
    console.error("Order modal not found!");
    return;
  }

  const pickupTime = formatTime(order.pickup_time);
  const pickupDate = new Date(order.pickup_date).toLocaleDateString();

  // Update modal content
  document.getElementById("modalOrderId").textContent = `#${order.order_id}`;
  document.getElementById("modalCustomer").textContent = order.customer_name;
  document.getElementById("modalEmail").textContent = order.customer_email;
  document.getElementById("modalPickupDate").textContent = pickupDate;
  document.getElementById("modalPickupTime").textContent = pickupTime;
  document.getElementById("modalPayment").textContent = order.transaction_id
    ? `COD (TXN: ${order.transaction_id})`
    : "Cash on Delivery";
  document.getElementById("modalTotal").textContent = `₱${order.total || 0}`;

  // Set current status in dropdown
  const statusSelect = document.getElementById("modalStatus");
  if (statusSelect && order.status) {
    statusSelect.value = order.status;
  }

  const itemsList = document.getElementById("modalItems");
  if (order.items && typeof order.items === "string") {
    itemsList.innerHTML = order.items
      .split(",")
      .map((item) => `<li>${item.trim()}</li>`)
      .join("");
  } else {
    itemsList.innerHTML = "<li>No items available</li>";
  }

  modal.style.display = "block";
}

function formatTime(timeString) {
  if (!timeString) return "N/A";
  const [hours, minutes] = timeString.split(":");
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;
  return `${formattedHour}:${minutes} ${ampm}`;
}

function filterOrders() {
  const statusFilter = document.getElementById("filter-status").value;
  const searchTerm = document.getElementById("searchOrder").value.toLowerCase();

  let filteredOrders = allOrders;

  // Filter by status
  if (statusFilter !== "all") {
    filteredOrders = filteredOrders.filter((order) => {
      const status = getOrderStatus(order);
      return status.class === statusFilter;
    });
  }

  // Filter by search term
  if (searchTerm) {
    filteredOrders = filteredOrders.filter(
      (order) =>
        order.customer_name?.toLowerCase().includes(searchTerm) ||
        order.customer_email?.toLowerCase().includes(searchTerm) ||
        order.order_id?.toString().includes(searchTerm) ||
        order.items?.toLowerCase().includes(searchTerm)
    );
  }

  renderOrders(filteredOrders);
}

async function viewOrderDetails(orderId) {
  try {
    const res = await fetch(`php/getOrderDetails.php?order_id=${orderId}`, {
      credentials: "include",
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        showOrderModal(data.order);
        return;
      }
    }
  } catch (error) {
    console.error("Error fetching order details:", error);
  }

  // Fallback: find order in current data
  const order = allOrders.find((o) => o.order_id == orderId);
  if (order) {
    showOrderModal(order);
  }
}

function showOrderModal(order) {
  const modal = document.getElementById("orderModal");
  if (!modal) {
    console.error("Order modal not found!");
    return;
  }

  const pickupTime = formatTime(order.pickup_time);
  const pickupDate = new Date(order.pickup_date).toLocaleDateString();

  // Update modal content
  document.getElementById("modalOrderId").textContent = `#${order.order_id}`;
  document.getElementById("modalCustomer").textContent = order.customer_name;
  document.getElementById("modalEmail").textContent = order.customer_email;
  document.getElementById("modalPickupDate").textContent = pickupDate;
  document.getElementById("modalPickupTime").textContent = pickupTime;
  document.getElementById("modalPayment").textContent = "Cash on Delivery";
  document.getElementById("modalTotal").textContent = `₱${order.total || 0}`;

  const itemsList = document.getElementById("modalItems");
  if (order.items && typeof order.items === "string") {
    itemsList.innerHTML = order.items
      .split(",")
      .map((item) => `<li>${item.trim()}</li>`)
      .join("");
  } else {
    itemsList.innerHTML = "<li>No items available</li>";
  }

  modal.style.display = "block";
}

async function updateOrderStatus(orderId) {
  const order = allOrders.find((o) => o.order_id == orderId);
  if (!order) {
    showMessage("Order not found!", "error");
    return;
  }

  // Show the modal and pre-fill with current order data
  showOrderModal(order);

  // Focus on the status dropdown for quick update
  setTimeout(() => {
    const statusSelect = document.getElementById("modalStatus");
    if (statusSelect) {
      statusSelect.focus();
    }
  }, 300);
}

async function saveOrderStatus() {
  const orderId = document
    .getElementById("modalOrderId")
    .textContent.replace("#", "");
  const newStatus = document.getElementById("modalStatus").value;
  const notes = document.getElementById("modalNotes").value;

  try {
    const res = await fetch("php/updateOrderStatus.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        order_id: orderId,
        status: newStatus,
        notes: notes,
      }),
      credentials: "include",
    });

    const data = await res.json();

    if (data.success) {
      showMessage("Order status updated successfully!", "success");
      document.getElementById("orderModal").style.display = "none";
      loadOrders(); // Reload orders to reflect changes
    } else {
      showMessage("Error updating order: " + data.message, "error");
    }
  } catch (error) {
    console.error("Error updating order:", error);
    showMessage("Failed to update order. Please try again.", "error");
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

// Initialize everything when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  console.log("DOM loaded, initializing orders...");

  // Load orders first
  loadOrders();

  // Filter events
  const filterStatus = document.getElementById("filter-status");
  const searchOrder = document.getElementById("searchOrder");

  if (filterStatus) {
    filterStatus.addEventListener("change", filterOrders);
  }

  if (searchOrder) {
    searchOrder.addEventListener("input", filterOrders);
  }

  // Export button
  const exportBtn = document.getElementById("exportBtn");
  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      alert("Export functionality would be implemented here");
    });
  }

  // Modal close functionality
  document.querySelectorAll(".close").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const modal = e.target.closest(".modal");
      if (modal) {
        modal.style.display = "none";
      }
    });
  });

  // Update status button
  const updateStatusBtn = document.getElementById("updateStatusBtn");
  if (updateStatusBtn) {
    updateStatusBtn.addEventListener("click", saveOrderStatus);
  }

  // Close modals on outside click
  window.addEventListener("click", (e) => {
    if (e.target.classList.contains("modal")) {
      e.target.style.display = "none";
    }
  });

  // Logout
  const logoutBtn = document.getElementById("btnlogout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = "index.html";
    });
  }
});
