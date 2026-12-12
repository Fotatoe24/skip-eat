function genBusinessID() {
  const prefix = "STK-";

  // Add date part (YYYYMMDD)
  const now = new Date();
  const datePart =
    now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, "0") +
    String(now.getDate()).padStart(2, "0");

  // Add random 5-digit number
  const randomPart = Math.floor(10000 + Math.random() * 90000);

  // Combine
  return `${prefix}${datePart}-${randomPart}`;
}
const business_id = document.getElementById("business_id");

// Toggle Owner Fields
document.getElementById("role").addEventListener("change", function () {
  let ownerFields = document.getElementById("ownerFields");
  if (this.value === "owner" || this.value === "seller") {
    business_id.value = genBusinessID(); // auto-generate ID
    ownerFields.style.display = "block";
  } else {
    business_id.value = "";
    ownerFields.style.display = "none";
  }
});

const role = document.getElementById("role");

// Handle form submit
document.getElementById("signupForm").addEventListener("submit", function (e) {
  e.preventDefault();
  let formData = new FormData(this);

  console.log(role.value);

  fetch("php/signup.php", {
    method: "POST",
    body: formData,
  })
    .then((res) => res.json())
    .then((data) => {
      let errorMsg = document.getElementById("errorMsg");

      if (data.success) {
        showToast("Sign-up success", "success");
        window.location.href = "index.html?success=1";
      } else {
        showToast("Sign-up unsuccessful", "error");
        errorMsg.innerText = data.message;
        errorMsg.style.visibility = "visible";

        this.querySelector("[name='password']").value = "";
        this.querySelector("[name='conPassword']").value = "";
      }
    })
    .catch((err) => console.error("Fetch error:", err));
});

// Hide error msg on typing
document
  .querySelectorAll("input[name='password'], input[name='conPassword']")
  .forEach((field) => {
    field.addEventListener("input", function () {
      document.getElementById("errorMsg").style.visibility = "hidden";
    });
  });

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

// Page animation transition
document.addEventListener("DOMContentLoaded", () => {
  document.body.classList.add("fade-in");

  document.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (link.hostname === window.location.hostname) {
        e.preventDefault();
        document.body.classList.add("fade-out");
        setTimeout(() => {
          window.location = link.href;
        }, 500);
      }
    });
  });
});
