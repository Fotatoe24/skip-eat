// Update dashboard with dynamic data
document.addEventListener("DOMContentLoaded", function () {
  // Set current date
  const currentDate = new Date();
  const options = { year: "numeric", month: "long", day: "numeric" };
  //document.getElementById('username').textContent = `Owner Dashboard - ${currentDate.toLocaleDateString('en-US', options)}`;

  // Order action buttons
  document.querySelectorAll(".action-btn").forEach((button) => {
    button.addEventListener("click", function () {
      const action = this.querySelector("i").className;
      const orderId = this.closest("tr").querySelector("td").textContent;

      if (action.includes("fa-check")) {
        alert(`Marking order ${orderId} as completed`);
        // Update status in backend
        this.closest("tr").querySelector(".status-badge").className =
          "status-badge status-completed";
        this.closest("tr").querySelector(".status-badge").textContent =
          "Completed";
      } else if (action.includes("fa-utensils")) {
        alert(`Marking order ${orderId} as ready for pickup`);
        // Update status in backend
        this.closest("tr").querySelector(".status-badge").className =
          "status-badge status-ready";
        this.closest("tr").querySelector(".status-badge").textContent = "Ready";
      } else if (action.includes("fa-eye")) {
        alert(`Showing details for order ${orderId}`);
        // Show order details modal
      } else if (action.includes("fa-redo")) {
        alert(`Creating a new order based on ${orderId}`);
        // Open new order with same items
      }
    });
  });

  // Quick action cards
  document.querySelectorAll(".action-card").forEach((card) => {
    card.addEventListener("click", function () {
      const action = this.querySelector("div").textContent;
      alert(`Navigating to ${action} section`);
      // In a real app, this would navigate to the appropriate page
    });
  });
});

document.addEventListener("DOMContentLoaded", () => {
  fetch("php/dashboard.php", {
    method: "GET",
    credentials: "include", // <-- important so PHP session works
  })
    .then((res) => {
      if (!res.ok) {
        throw new Error("Network response was not ok");
      }
      return res.json();
    })
    .then((data) => {
      if (data.success) {
        console.log("Dashboard Data:", data);

        // Example: update HTML with the values
        document.getElementById("fullname").textContent = data.fullname;
        document.getElementById("username").textContent = data.business_name;
        document.getElementById("productcount").textContent =
          data.active_products;
        document.getElementById("totalProduct").textContent =
          "Total Products: " + data.total_products;
        document.getElementById("totalOrders").textContent = data.total_orders;
      } else {
        alert("Error: " + data.message);
      }
    })
    .catch((err) => {
      console.error("Fetch error:", err);
    });
});
