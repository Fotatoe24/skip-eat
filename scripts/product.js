// Hamburger menu functionality
document.addEventListener("DOMContentLoaded", function () {
  const hamburgerMenu = document.getElementById("hamburgerMenu");
  const navMenu = document.getElementById("navMenu");

  if (hamburgerMenu && navMenu) {
    hamburgerMenu.addEventListener("click", function () {
      navMenu.classList.toggle("active");
    });

    // Close menu when clicking outside
    document.addEventListener("click", function (event) {
      if (
        navMenu.classList.contains("active") &&
        !event.target.closest(".nav-menu") &&
        !event.target.closest(".hamburger-menu")
      ) {
        navMenu.classList.remove("active");
      }
    });
  }

  // Logout functionality
  const logoutBtn = document.getElementById("btnlogout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      // In a real app, this would log the user out
      //alert("Logging out...");
      window.location.href = "index.html";
    });
  }
});

// Modal Functions
function openUploadModal() {
  document.getElementById("uploadModal").style.display = "flex";
}

function closeUploadModal() {
  document.getElementById("uploadModal").style.display = "none";
  document.getElementById("productForm").reset();
  document.getElementById("previewImg").style.display = "none";
  document.getElementById("placeholder-text").style.display = "block";
  document.getElementById("successMessage").style.display = "none";
}

function openEditModal(
  id,
  name,
  price,
  description,
  category,
  stock,
  imageSrc
) {
  document.getElementById("editItemId").value = id;
  document.getElementById("editItemName").value = name;
  document.getElementById("editPrice").value = price;
  document.getElementById("editDescription").value = description;
  document.getElementById("editCategory").value = category;
  document.getElementById("editStock").value = stock;

  if (imageSrc) {
    document.getElementById("editModalImage").src = imageSrc;
    document.getElementById("editModalImage").style.display = "block";
  }

  document.getElementById("editModal").style.display = "flex";
}

function closeEditModal() {
  document.getElementById("editModal").style.display = "none";
}

function openDeleteModal(id, name) {
  document.getElementById(
    "deleteMessage"
  ).textContent = `Are you sure you want to delete "${name}"? This action cannot be undone.`;

  document.getElementById("deleteModal").dataset.itemId = id;
  document.getElementById("deleteModal").dataset.itemName = name;

  document.getElementById("deleteModal").style.display = "flex";
}

function closeDeleteModal() {
  document.getElementById("deleteModal").style.display = "none";
  delete document.getElementById("deleteModal").dataset.itemId;
  delete document.getElementById("deleteModal").dataset.itemName;
}

// Image Preview for Upload Modal
document
  .getElementById("fileInput")
  .addEventListener("change", function (event) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function (e) {
        document.getElementById("previewImg").src = e.target.result;
        document.getElementById("previewImg").style.display = "block";
        document.getElementById("placeholder-text").style.display = "none";
      };
      reader.readAsDataURL(file);
    }
  });

// Edit Image Preview
document
  .getElementById("editFileInput")
  .addEventListener("change", function (event) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function (e) {
        document.getElementById("editModalImage").src = e.target.result;
        document.getElementById("editModalImage").style.display = "block";
      };
      reader.readAsDataURL(file);
    }
  });

// Form submission handlers
document.getElementById("productForm").addEventListener("submit", function (e) {
  e.preventDefault();
  showLoading();
});

document
  .getElementById("editproductForm")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    // In a real app, this would submit the form data
    //alert("Menu item updated successfully!");
    closeEditModal();
  });

// Close modals when clicking outside
document.getElementById("deleteModal").addEventListener("click", function (e) {
  if (e.target === this) {
    closeDeleteModal();
  }
});

document.getElementById("editModal").addEventListener("click", function (e) {
  if (e.target === this) {
    closeEditModal();
  }
});

document.getElementById("uploadModal").addEventListener("click", function (e) {
  if (e.target === this) {
    closeUploadModal();
  }
});

// Close modals with Escape key
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    if (document.getElementById("deleteModal").style.display === "flex") {
      closeDeleteModal();
    }
    if (document.getElementById("editModal").style.display === "flex") {
      closeEditModal();
    }
    if (document.getElementById("uploadModal").style.display === "flex") {
      closeUploadModal();
    }
  }
});

// Loading simulation
let progress = 0;

function showLoading() {
  const overlay = document.getElementById("loadingOverlay");
  const progressBar = document.getElementById("progressBar");
  const statusText = document.getElementById("statusText");

  overlay.classList.add("active");
  progress = 0;
  progressBar.style.width = "0%";

  const interval = setInterval(() => {
    progress += 5;
    progressBar.style.width = progress + "%";

    if (progress === 5) statusText.textContent = "Validating data...";
    if (progress === 20) statusText.textContent = "Establishing connection...";
    if (progress === 40) statusText.textContent = "Saving to database...";
    if (progress === 70) statusText.textContent = "Finalizing...";
    if (progress === 90) statusText.textContent = "Almost done...";

    if (progress >= 100) {
      clearInterval(interval);
      statusText.textContent = "Complete!";

      setTimeout(() => {
        overlay.classList.remove("active");
        const successMessage = document.getElementById("successMessage");
        successMessage.style.display = "block";

        // Reset form
        document.getElementById("productForm").reset();
        document.getElementById("previewImg").style.display = "none";
        document.getElementById("placeholder-text").style.display = "block";

        // Hide success message after 3 seconds and close modal
        setTimeout(() => {
          successMessage.style.display = "none";
          closeUploadModal();
          renderMenu();

          // In a real app, this would refresh the menu items
          //alert("Menu item added successfully!");
        }, 2000);
      }, 800);
    }
  }, 150);
}

// Toggle switch functionality
document.querySelectorAll(".toggle-switch input").forEach((switchEl) => {
  switchEl.addEventListener("change", function () {
    const card = this.closest(".menu-card");
    const itemName = card.querySelector("h3").textContent;
    const isAvailable = this.checked;

    // In a real app, this would update the availability in the database
    console.log(`${itemName} availability set to: ${isAvailable}`);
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
      } else {
        //alert("Error: " + data.message);
      }
    })
    .catch((err) => {
      console.error("Fetch error:", err);
    });
});

document.getElementById("productForm").addEventListener("submit", function (e) {
  e.preventDefault();

  const formData = new FormData(this);

  fetch("php/product_upload.php", {
    method: "POST",
    body: formData,
  })
    .then(async (res) => {
      const ct = res.headers.get("content-type") || "";
      if (ct.includes("application/json")) return res.json();
      const text = await res.text();
      throw new Error("Non-JSON response:\n" + text.slice(0, 500));
    })
    .then((data) => {
      console.log("Upload response:", data);
      if (data.success) {
        renderMenu();
        closeUploadModal();
      } else {
        console.log("Error: " + data.message);
      }
    })
    .catch((err) => {
      console.error("Upload error:", err);
      console.log("Upload failed.\n" + err.message);
    });
});

function renderMenu() {
  fetch("php/product_fetch.php") // update your endpoint
    .then((res) => res.json())
    .then((data) => {
      if (!data.success) {
        console.error("Fetch menu error:", data.message);
        return;
      }

      const grid = document.querySelector(".product-grid");
      const addCard = document.querySelector(".add-card");

      // Remove old cards
      document.querySelectorAll(".menu-card").forEach((el) => el.remove());

      data.order_listing.forEach((item) => {
        const card = document.createElement("div");
        card.classList.add("menu-card");
        card.dataset.id = item.id;

        card.innerHTML = `
          <img src="${item.image || "asset/placeholder.png"}" alt="${
          item.name
        }">
          <div class="menu-card-content">
            <h3>${item.name}</h3>
            <p>${item.description || ""}</p>
            <div class="menu-card-details">
              <div class="price">₱${item.price}</div>
              <div class="stock ${
                item.stock > 10 ? "stock-high" : "stock-low"
              }">
                ${item.stock} left
              </div>
            </div>
            <div class="availability-toggle">
              <span>Available:</span>
              <label class="toggle-switch">
                <input type="checkbox" ${item.active ? "checked" : ""}>
                <span class="slider"></span>
              </label>
            </div>
            <div class="menu-card-actions">
              <button class="btn btn-edit">
                <i class="fas fa-edit"></i> Edit
              </button>
              <button class="btn btn-delete">
                <i class="fas fa-trash"></i> Delete
              </button>
            </div>
          </div>
        `;

        // ✅ Toggle availability
        const toggle = card.querySelector(".availability-toggle input");
        toggle.addEventListener("change", async (e) => {
          const status = e.target.checked ? "active" : "offline";

          try {
            const response = await fetch("php/product_status.php", {
              method: "POST",
              headers: {
                "Content-Type": "application/x-www-form-urlencoded",
              },
              body: `id=${item.id}&active=${encodeURIComponent(status)}`,
            });

            const result = await response.json();
            if (result.success) {
              console.log(
                `Status updated for: ${item.name} → ${result.status}`
              );
            } else {
              console.error("Status update failed:", result.message);
              e.target.checked = !e.target.checked; // rollback toggle
            }
          } catch (error) {
            console.error("Error:", error);
            e.target.checked = !e.target.checked; // rollback toggle
          }
        });

        // ✅ Edit button
        const editBtn = card.querySelector(".btn-edit");
        editBtn.addEventListener("click", () => {
          openEditModal(
            item.id,
            item.name,
            item.price,
            item.description,
            item.category,
            item.stock,
            item.image
          );
        });

        // ✅ Delete button
        const deleteBtn = card.querySelector(".btn-delete");
        deleteBtn.addEventListener("click", () => {
          openDeleteModal(item.id, item.name);
        });

        grid.insertBefore(card, addCard);
      });
    })
    .catch((err) => console.error("Fetch menu error:", err));
}

// Handle edit form submission
document
  .getElementById("editproductForm")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    const formData = new FormData(this);

    fetch("php/product_edit.php", {
      method: "POST",
      body: formData,
    })
      .then(async (res) => {
        const ct = res.headers.get("content-type") || "";
        const text = await res.text();
        console.log("RAW RESPONSE:", text);
        if (ct.includes("application/json")) return JSON.parse(text);
        throw new Error("Non-JSON response:\n" + text);
      })

      .then((data) => {
        console.log("Update response:", data);
        if (data.success) {
          renderMenu();
          closeEditModal();
        } else {
          console.log("Error: " + data.message);
        }
      })
      .catch((err) => {
        console.error("Update error:", err);
        console.log("Update failed.\n" + err.message);
      });
  });

// Handle delete confirmation
document.getElementById("confirmDelete").addEventListener("click", function () {
  const productId = document.getElementById("deleteModal").dataset.itemId;
  const productName = document.getElementById("deleteModal").dataset.itemName;

  if (!productId) return;

  // Show loading state
  const deleteBtn = document.getElementById("confirmDelete");
  const originalText = deleteBtn.textContent;
  deleteBtn.textContent = "Deleting...";
  deleteBtn.disabled = true;

  // Send delete request
  fetch("php/product_delete.php", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: `id=${encodeURIComponent(productId)}`,
  })
    .then(async (res) => {
      const text = await res.text();
      console.log("RAW RESPONSE:", text); // ✅ helps debug PHP errors
      if (res.headers.get("content-type")?.includes("application/json")) {
        return JSON.parse(text);
      }
      throw new Error("Non-JSON response:\n" + text);
    })
    .then((data) => {
      if (data.success) {
        // Remove the card from the DOM
        const card = document.querySelector(
          `.menu-card[data-id="${productId}"]`
        );
        if (card) {
          card.style.opacity = "0";
          card.style.transition = "opacity 0.3s ease";
          setTimeout(() => {
            card.remove();
            // Show success message
            console.log(`"${productName}" has been successfully deleted.`);
          }, 300);
        }
      } else {
        console.log("Delete failed: " + data.message);
      }

      // Close modal
      closeDeleteModal();
    })
    .catch((err) => {
      console.error("Delete fetch error:", err);
      console.log("Error deleting property.");
    })
    .finally(() => {
      // Reset button state
      deleteBtn.textContent = originalText;
      deleteBtn.disabled = false;
    });
});

// Handle cancel delete
document
  .getElementById("cancelDelete")
  .addEventListener("click", closeDeleteModal);

renderMenu();
