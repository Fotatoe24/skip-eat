// Create Web Worker from Blob to avoid separate file
const workerCode = `
            let timerInterval = null;

            self.onmessage = function(e) {
                const { action, seconds, email } = e.data;
                
                if (action === 'start') {
                    // Clear any existing timer
                    if (timerInterval) {
                        clearInterval(timerInterval);
                    }
                    
                    let remaining = seconds;
                    
                    // Send initial countdown message
                    self.postMessage({ action: 'update', seconds: remaining, email: email });
                    
                    // Start countdown
                    timerInterval = setInterval(() => {
                        remaining--;
                        
                        if (remaining <= 0) {
                            clearInterval(timerInterval);
                            self.postMessage({ action: 'expired', email: email });
                        } else {
                            self.postMessage({ action: 'update', seconds: remaining, email: email });
                        }
                    }, 1000);
                } else if (action === 'stop') {
                    if (timerInterval) {
                        clearInterval(timerInterval);
                        timerInterval = null;
                    }
                }
            };
        `;

const blob = new Blob([workerCode], { type: "application/javascript" });
const workerUrl = URL.createObjectURL(blob);

// Global variable to track the timer worker
let timerWorker = new Worker(workerUrl);

// Store form data to repopulate on error (using sessionStorage)
let formData = {
  email: sessionStorage.getItem("loginEmail") || "",
  password: sessionStorage.getItem("loginPassword") || "",
};

// Function to check if current email is locked
function isEmailLocked(email) {
  const lockoutData = localStorage.getItem("lockoutData");
  if (!lockoutData) return false;

  try {
    const data = JSON.parse(lockoutData);
    return data.email === email && data.lockoutUntil > Date.now();
  } catch (e) {
    return false;
  }
}

// Function to start or update the lockout timer for a specific email
function startLockoutTimer(seconds, email) {
  // Save lockout data with exact expiration time
  const lockoutUntil = Date.now() + seconds * 1000;
  localStorage.setItem(
    "lockoutData",
    JSON.stringify({
      email: email,
      lockoutUntil: lockoutUntil,
      remainingSeconds: seconds,
    })
  );

  const currentEmail = document.getElementById("emailField").value;

  // Only disable form if the locked email matches the current email
  if (email === currentEmail) {
    document.getElementById("pwd").disabled = true;
    document.getElementById("loginBtn").disabled = true;
    document.getElementById("togglePwd").disabled = true;

    // Update timer immediately
    updateTimerDisplay(seconds);

    // Start the worker timer
    timerWorker.postMessage({
      action: "start",
      seconds: seconds,
      email: email,
    });
  }
}

// Function to update the timer display
function updateTimerDisplay(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  if (mins > 0) {
    // Show minutes and seconds with "min" label
    document.getElementById(
      "errorMsg"
    ).textContent = `Account locked. Try again in ${mins}:${
      secs < 10 ? "0" : ""
    }${secs} min`;
  } else {
    // Show only seconds with "sec" label
    document.getElementById(
      "errorMsg"
    ).textContent = `Account locked. Try again in ${secs} sec`;
  }

  document.getElementById("errorMsg").style.visibility = "visible";
}

// Check lockout status for an email
function checkLockoutStatus(email) {
  if (!email) return;

  // Use relative path to the PHP file
  fetch("php/check_lockout.php?email=" + encodeURIComponent(email))
    .then((res) => {
      if (!res.ok) {
        throw new Error("Network response was not ok: " + res.status);
      }
      return res.json();
    })
    .then((data) => {
      if (data.locked && data.lockout_seconds > 0) {
        startLockoutTimer(data.lockout_seconds, email);
      }
    })
    .catch((err) => {
      console.error("Lockout check error:", err);
    });
}

// Save form data when inputs change
document
  .querySelector("input[name='email']")
  .addEventListener("input", function () {
    formData.email = this.value;
    sessionStorage.setItem("loginEmail", this.value);
    checkLockoutStatus(this.value);
  });

document
  .querySelector("input[name='password']")
  .addEventListener("input", function () {
    formData.password = this.value;
    sessionStorage.setItem("loginPassword", this.value);
    document.getElementById("eyeicon").style.visibility = this.value
      ? "visible"
      : "hidden";
  });

// Repopulate form fields if they were previously filled
window.addEventListener("load", function () {
  if (formData.email) {
    document.querySelector("input[name='email']").value = formData.email;
    checkLockoutStatus(formData.email);
  }
  if (formData.password) {
    document.querySelector("input[name='password']").value = formData.password;
    document.getElementById("eyeicon").style.visibility = "visible";
  }

  // Check if page was reloaded and we need to restore timer state
  const lockoutData = localStorage.getItem("lockoutData");
  if (lockoutData) {
    try {
      const data = JSON.parse(lockoutData);
      const remainingSeconds = Math.max(
        0,
        Math.floor((data.lockoutUntil - Date.now()) / 1000)
      );

      if (remainingSeconds > 0) {
        // Check if the email in the form matches the locked email
        const currentEmail = document.getElementById("emailField").value;
        if (currentEmail === data.email) {
          startLockoutTimer(remainingSeconds, data.email);
        }
      } else {
        // Clear expired lockout
        localStorage.removeItem("lockoutData");
      }
    } catch (e) {
      localStorage.removeItem("lockoutData");
    }
  }

  document.body.classList.add("fade-in");

  document.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", (e) => {
      if (link.hostname === window.location.hostname) {
        e.preventDefault();
        document.body.classList.add("fade-out");
        setTimeout(() => {
          window.location = link.href;
        }, 500); // matches transition duration
      }
    });
  });

  // Check if email field changes to a non-locked email
  document.getElementById("emailField").addEventListener("change", function () {
    const email = this.value;
    const lockoutData = localStorage.getItem("lockoutData");

    if (lockoutData) {
      try {
        const data = JSON.parse(lockoutData);
        // If the email changed to a non-locked one, enable form
        if (email !== data.email || data.lockoutUntil <= Date.now()) {
          document.getElementById("pwd").disabled = false;
          document.getElementById("loginBtn").disabled = false;
          document.getElementById("togglePwd").disabled = false;
          document.getElementById("errorMsg").style.visibility = "hidden";

          // Stop the timer if it's running for a different email
          if (email !== data.email) {
            timerWorker.postMessage({ action: "stop" });
          }
        } else if (email === data.email && data.lockoutUntil > Date.now()) {
          // If the email changed to a locked one, disable form
          const remainingSeconds = Math.max(
            0,
            Math.floor((data.lockoutUntil - Date.now()) / 1000)
          );
          startLockoutTimer(remainingSeconds, data.email);
        }
      } catch (e) {
        localStorage.removeItem("lockoutData");
      }
    }
  });
});

// Set up worker message handler
timerWorker.onmessage = function (e) {
  const { action, seconds: remainingSeconds, email: workerEmail } = e.data;

  if (action === "update") {
    // Update the display
    updateTimerDisplay(remainingSeconds);

    // Update the stored remaining time
    const lockoutData = JSON.parse(localStorage.getItem("lockoutData") || "{}");
    if (lockoutData.email === workerEmail) {
      lockoutData.remainingSeconds = remainingSeconds;
      localStorage.setItem("lockoutData", JSON.stringify(lockoutData));
    }
  } else if (action === "expired") {
    // Timer expired
    const errorMsg = document.getElementById("errorMsg");
    const currentEmail = document.getElementById("emailField").value;

    // Only update UI if the locked email matches the current email
    if (workerEmail === currentEmail) {
      errorMsg.textContent = "Account unlocked. You can try again.";

      // Re-enable form elements
      document.getElementById("pwd").disabled = false;
      document.getElementById("loginBtn").disabled = false;
      document.getElementById("togglePwd").disabled = false;

      // Clear password field
      document.getElementById("pwd").value = "";
    }

    // Clear expired lockout
    localStorage.removeItem("lockoutData");
  }
};

document.getElementById("loginForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const email = document.getElementById("emailField").value;

  // Check if this email is currently locked
  if (isEmailLocked(email)) {
    const lockoutData = JSON.parse(localStorage.getItem("lockoutData") || "{}");
    const remainingSeconds = Math.max(
      0,
      Math.floor((lockoutData.lockoutUntil - Date.now()) / 1000)
    );
    if (remainingSeconds > 0) {
      document.getElementById(
        "errorMsg"
      ).textContent = `Account locked. Try again in ${Math.ceil(
        remainingSeconds / 60
      )} minutes.`;
      document.getElementById("errorMsg").style.visibility = "visible";
      return;
    }
  }

  let formData = new FormData(this);
  fetch("php/login.php", {
    method: "POST",
    body: formData,
  })
    .then((res) => {
      console.log("Response status:", res.status);
      return res.text(); // First get as text to see what we're receiving
    })
    .then((text) => {
      console.log("Raw response:", text);
      try {
        const data = JSON.parse(text);
        console.log("Parsed JSON:", data);

        if (data.success) {
          // Clear stored data on successful login
          sessionStorage.removeItem("loginEmail");
          sessionStorage.removeItem("loginPassword");

          // Clear any lockout data on successful login
          if (localStorage.getItem("lockoutData")) {
            const lockoutData = JSON.parse(localStorage.getItem("lockoutData"));
            if (lockoutData.email === data.email) {
              localStorage.removeItem("lockoutData");
            }
          }

          // Stop the timer worker
          timerWorker.postMessage({ action: "stop" });

          // Redirect on success
          window.location.href = data.dashboard;
        } else {
          // Show error message
          const errorMsg = document.getElementById("errorMsg");

          // If needs verification, show clickable link
          if (data.needs_verification) {
            errorMsg.innerHTML = `${data.message} <a href="#" id="resendVerification">Resend verification email</a>`;
            errorMsg.style.visibility = "visible";

            // Attach click handler
            const resendLink = document.getElementById("resendVerification");
            if (resendLink) {
              resendLink.addEventListener("click", function (e) {
                e.preventDefault();
                resendVerification(data.email);
              });
            }
          } else {
            // Default error handling
            errorMsg.textContent = data.message;
            errorMsg.style.visibility = "visible";
          }

          // Clear password field on failed attempt
          document.getElementById("pwd").value = "";

          // Handle account lockout
          if (
            data.locked ||
            data.message.includes("Account locked") ||
            data.message.includes("Too many failed attempts")
          ) {
            const lockoutSeconds = data.remaining_seconds || 15 * 60;
            startLockoutTimer(lockoutSeconds, data.email);
          }
        }
      } catch (e) {
        console.error("JSON parse error:", e, "Response was:", text);
      }
    })
    .catch((err) => console.error("Fetch error:", err));
});

document.querySelectorAll("input[name='password']").forEach((field) => {
  field.addEventListener("input", function () {
    // Only hide error if it's not a lockout message
    const errorMsg = document.getElementById("errorMsg");
    if (
      !errorMsg.textContent.includes("Account locked") &&
      !errorMsg.textContent.includes("attempts remaining")
    ) {
      errorMsg.style.visibility = "hidden";
    }
    document.getElementById("eyeicon").style.visibility = "visible";
  });
});

// Allow email field to be edited even during lockout
document.getElementById("emailField").addEventListener("input", function () {
  // Only hide error if it's not a lockout message
  const errorMsg = document.getElementById("errorMsg");
  if (
    !errorMsg.textContent.includes("Account locked") &&
    !errorMsg.textContent.includes("attempts remaining")
  ) {
    errorMsg.style.visibility = "hidden";
  }
});

const input = document.getElementById("pwd");
const btn = document.getElementById("togglePwd");
const eyeOpen = document.getElementById("eye-open");
const eyeClosed = document.getElementById("eye-closed");

// Preload both PNGs to avoid first-click flicker
//  ["asset/open.svg", "asset/close.svg"].forEach((src) => {
//  const i = new Image();
//    i.src = src;
//  });

function setVisible(visible) {
  input.type = visible ? "text" : "password";

  // crossfade icons
  if (visible) {
    eyeOpen.classList.add("hidden");
    eyeClosed.classList.remove("hidden");
    //btn.setAttribute("aria-label", "Hide password");
    // btn.setAttribute("aria-pressed", "true");
  } else {
    eyeClosed.classList.add("hidden");
    eyeOpen.classList.remove("hidden");
    // btn.setAttribute("aria-label", "Show password");
    // btn.setAttribute("aria-pressed", "false");
  }
}

btn.addEventListener("click", () => {
  // Only allow toggling if not locked out
  if (!document.getElementById("pwd").disabled) {
    const visible = input.type === "password";
    setVisible(visible);
  }
});

// Allow pressing Enter on the field to submit without toggling
// but support keyboard toggle via Ctrl+Shift+P (optional)
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.shiftKey && (e.key === "P" || e.key === "p")) {
    e.preventDefault();
    // Only allow toggling if not locked out
    if (!document.getElementById("pwd").disabled) {
      setVisible(input.type === "password");
    }
  }
});
function resendVerification(email) {
  fetch("php/resend_verification.php", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "email=" + encodeURIComponent(email),
  })
    .then((res) => res.text())
    .then((text) => {
      console.log("Raw response:", text);
      try {
        const data = JSON.parse(text);
        console.log(data.message);
      } catch (e) {
        console.log(
          "Server did not return valid JSON. See console for details."
        );
      }
    })
    .catch((err) => {
      console.log("Error resending verification email: " + err);
    });
}

// Clean up the worker when the page is unloaded
window.addEventListener("beforeunload", function () {
  timerWorker.terminate();
  URL.revokeObjectURL(workerUrl);
});
