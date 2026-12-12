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
        alert("Error: " + data.message);
      }
    })
    .catch((err) => {
      console.error("Fetch error:", err);
    });
});

// Simple function to check if element exists
function elementExists(id) {
  const element = document.getElementById(id);
  const exists = !!element;
  console.log(`Element ${id} exists:`, exists);
  return exists;
}

document.addEventListener("DOMContentLoaded", () => {
  console.log("=== DOM LOADED ===");

  // Hamburger menu
  const hamburgerMenu = document.getElementById("hamburgerMenu");
  const navMenu = document.getElementById("navMenu");
  if (hamburgerMenu && navMenu) {
    hamburgerMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      navMenu.classList.toggle("active");
    });
  }
  document.addEventListener("click", (e) => {
    if (
      navMenu &&
      navMenu.classList.contains("active") &&
      !e.target.closest(".nav-menu") &&
      !e.target.closest(".hamburger-menu")
    ) {
      navMenu.classList.remove("active");
    }
  });
  if (navMenu) {
    navMenu.addEventListener("click", (e) => {
      if (window.innerWidth <= 768 && e.target.tagName === "A")
        navMenu.classList.remove("active");
    });
  }

  // Logout
  const logoutBtn = document.getElementById("btnlogout");
  if (logoutBtn)
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = "index.html";
    });

  // Fetch user data and update UI
  fetchUserData();

  // Forms
  const personalInfoForm = document.getElementById("personal-info-form");
  if (personalInfoForm)
    personalInfoForm.addEventListener("submit", handlePersonalInfoSubmit);

  const passwordForm = document.getElementById("password-form");
  if (passwordForm)
    passwordForm.addEventListener("submit", handlePasswordSubmit);
});

// Function to get member since date from registration date
function getMemberSinceDate(registrationDate) {
  if (!registrationDate) return "Unknown";

  const date = new Date(registrationDate);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
  });
}

// Function to update user interface with user data
function updateUserInterface(data) {
  console.log("Updating UI with data:", data);

  // Update profile elements
  const elementsToUpdate = [
    { id: "fullname", value: data.fullname },
    { id: "dropdown-user-name", value: data.fullname },
    { id: "dropdown-user-email", value: data.email },
    { id: "profile-name", value: data.fullname },
    { id: "profile-email", value: data.email },
    { id: "email-input", value: data.email, isInput: true },
    { id: "fullname-input", value: data.fullname, isInput: true },
    { id: "member-since", value: getMemberSinceDate(data.member_since) },
  ];

  elementsToUpdate.forEach((item) => {
    const element = document.getElementById(item.id);
    if (element) {
      if (item.isInput) {
        element.value = item.value || "";
      } else {
        element.textContent = item.value || "Loading...";
      }
    }
  });

  // Update avatar initials
  const avatar = document.getElementById("profile-avatar");
  if (avatar && data.fullname) {
    const names = data.fullname.split(" ");
    let initials = "";
    if (names.length > 0) {
      initials = names[0].charAt(0);
      if (names.length > 1) {
        initials += names[names.length - 1].charAt(0);
      }
    }
    avatar.textContent = initials;
  }
}

// Function to fetch user data from session
function fetchUserData() {
  // Try to get data from sessionStorage first
  const sessionData = sessionStorage.getItem("userData");
  if (sessionData) {
    try {
      const data = JSON.parse(sessionData);
      updateUserInterface(data);
      return;
    } catch (e) {
      console.error("Error parsing session data:", e);
    }
  }

  // If not in sessionStorage, fetch from server
  fetch("php/get_user_data.php")
    .then((res) => {
      if (!res.ok) {
        throw new Error("Network response was not ok: " + res.status);
      }
      return res.json();
    })
    .then((data) => {
      console.log("User data received:", data);

      if (data.success) {
        // Store in sessionStorage for future use
        sessionStorage.setItem("userData", JSON.stringify(data));
        updateUserInterface(data);
      } else {
        console.error("Failed to fetch user data:", data.message);
        // If not authenticated, redirect to login
        if (data.message.includes("not logged in")) {
          window.location.href = "index.html";
        }
      }
    })
    .catch((err) => {
      console.error("Fetch error:", err);
    });
}

// Function to show status message
function showToast(elementId, message, isError = false) {
  const element = document.getElementById(elementId);
  if (element) {
    element.textContent = message;
    element.style.color = isError ? "red" : "green";
    element.style.display = "block";

    // Hide after 5 seconds
    setTimeout(() => {
      element.style.display = "none";
    }, 5000);
  }
}

// Function to handle personal info form submission
function handlePersonalInfoSubmit(e) {
  e.preventDefault();

  // Get the input element
  const fullnameInput = document.getElementById("fullname-input");

  // Check if the element exists
  if (!fullnameInput) {
    console.error("Fullname input element not found");
    alert("Error: Form element not found. Please refresh the page.");
    return;
  }

  // Get form values
  const formData = {
    fullname: fullnameInput.value,
  };

  console.log("Sending update request:", formData);
  showToast("save-status", "Saving...", false);

  // Send update request to working script
  fetch("php/update_profile.php", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(formData),
  })
    .then((response) => {
      console.log("Response status:", response.status);
      return response.json();
    })
    .then((data) => {
      console.log("Update response:", data);

      if (data.success) {
        showToast("save-status", "Profile updated successfully!", false);

        // Update the UI
        const profileName = document.getElementById("profile-name");
        const fullnameElement = document.getElementById("fullname");
        const dropdownName = document.getElementById("dropdown-user-name");
        const avatar = document.getElementById("profile-avatar");

        if (profileName) profileName.textContent = formData.fullname;
        if (fullnameElement) fullnameElement.textContent = formData.fullname;
        if (dropdownName) dropdownName.textContent = formData.fullname;

        // Update avatar initials
        if (avatar) {
          const names = formData.fullname.split(" ");
          let initials = "";
          if (names.length > 0) {
            initials = names[0].charAt(0);
            if (names.length > 1) {
              initials += names[names.length - 1].charAt(0);
            }
          }
          avatar.textContent = initials;
        }

        // Update session storage
        const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
        userData.fullname = formData.fullname;
        sessionStorage.setItem("userData", JSON.stringify(userData));
      } else {
        showToast("save-status", "Error: " + data.message, true);
      }
    })
    .catch((error) => {
      console.error("Error:", error);
      showToast(
        "save-status",
        "Error updating profile. Please try again.",
        true
      );
    });
}

// Function to handle password form submission
function handlePasswordSubmit(e) {
  e.preventDefault();

  const currentPassword = document.getElementById("current-password");
  const newPassword = document.getElementById("new-password");
  const confirmPassword = document.getElementById("confirm-password");

  // Check if elements exist
  if (!currentPassword || !newPassword || !confirmPassword) {
    console.error("Password form elements not found");
    alert("Error: Form elements not found. Please refresh the page.");
    return;
  }

  if (newPassword.value !== confirmPassword.value) {
    showToast("password-status", "New passwords do not match!", true);
    return;
  }

  if (newPassword.value.length < 8) {
    showToast(
      "password-status",
      "Password must be at least 8 characters long!",
      true
    );
    return;
  }

  const formData = {
    current_password: currentPassword.value,
    new_password: newPassword.value,
    confirm_password: confirmPassword.value,
  };

  console.log("Sending password update request:", formData);
  showToast("password-status", "Updating password...", false);

  // Send update request
  fetch("php/update_password.php", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(formData),
  })
    .then((response) => {
      console.log("Password response status:", response.status);
      return response.json();
    })
    .then((data) => {
      console.log("Password update response:", data);

      if (data.success) {
        showToast("password-status", "Password updated successfully!", false);
        const passwordForm = document.getElementById("password-form");
        if (passwordForm) passwordForm.reset();
      } else {
        showToast("password-status", "Error: " + data.message, true);
      }
    })
    .catch((error) => {
      console.error("Error:", error);
      showToast(
        "password-status",
        "Error updating password. Please try again.",
        true
      );
    });
}

// Fetch user data
fetchUserData();

// Handle personal info form submission
const personalInfoForm = document.getElementById("personal-info-form");
if (personalInfoForm) {
  console.log("Personal info form found, adding event listener");
  personalInfoForm.addEventListener("submit", handlePersonalInfoSubmit);
} else {
  console.error("Personal info form not found");
}

// Handle password form submission
const passwordForm = document.getElementById("password-form");
if (passwordForm) {
  console.log("Password form found, adding event listener");
  passwordForm.addEventListener("submit", handlePasswordSubmit);
} else {
  console.error("Password form not found");
}

console.log("=== INITIALIZATION COMPLETE ===");

function showToast(message, type = "default") {
  const toast = document.getElementById("toast");
  const toastIcon = document.getElementById("toast-icon");
  const toastMessage = document.getElementById("toast-message");

  toastMessage.textContent = message;

  // Set icon based on type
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

  // Hide after 3 seconds
  setTimeout(() => {
    toast.className = "toast";
  }, 3000);
}
