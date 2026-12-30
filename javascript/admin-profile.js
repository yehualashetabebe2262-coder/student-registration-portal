// =====================================
// LOAD ADMIN PROFILE INFORMATION
// =====================================

async function loadAdminProfile() {
  try {
    const response = await fetch("/admin/me");

    if (!response.ok) {
      window.location.href = "/login.html";
      return;
    }

    const admin = await response.json();

    // Display admin information
    document.getElementById("adminId").textContent = admin.adminId;

    document.getElementById("adminUsername").textContent = admin.username;

    document.getElementById("adminEmail").textContent = admin.email;
    // Fill the Edit Profile form
    document.getElementById("editUsername").value = admin.username;
    document.getElementById("editEmail").value = admin.email;
    // Display first letter of admin username
    const firstLetter = admin.username.charAt(0).toUpperCase();

    document.querySelector(".profile-avatar").textContent = firstLetter;
  } catch (error) {
    console.error("Error loading admin profile:", error);

    showToast("Unable to load admin profile.", "error");
  }
}
// Load profile when page opens
loadAdminProfile();
// =====================================
// CHANGE ADMIN PASSWORD
// =====================================

const changePasswordForm = document.getElementById("changePasswordForm");

if (changePasswordForm) {
  changePasswordForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const passwordMessage = document.getElementById("passwordMessage");

    passwordMessage.textContent = "";
    passwordMessage.style.color = "red";

    // Check whether new passwords match
    if (newPassword !== confirmPassword) {
      passwordMessage.textContent = "New passwords do not match!";
      return;
    }

    // Check password length
    if (newPassword.length < 8) {
      passwordMessage.textContent =
        "Password must be at least 8 characters long.";
      return;
    }

    try {
      const response = await fetch("/admin/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword: currentPassword,
          newPassword: newPassword,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        passwordMessage.style.color = "green";
        passwordMessage.textContent = result.message;

        changePasswordForm.reset();
      } else {
        passwordMessage.textContent = result.message;
      }
    } catch (error) {
      console.error("Password change error:", error);
      passwordMessage.textContent = "Unable to connect to the server.";
    }
  });
}
// =====================================
// UPDATE ADMIN PROFILE
// =====================================

const editAdminProfileForm = document.getElementById("editAdminProfileForm");

if (editAdminProfileForm) {
  editAdminProfileForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const username = document.getElementById("editUsername").value.trim();
    const email = document.getElementById("editEmail").value.trim();

    const profileMessage = document.getElementById("profileMessage");

    profileMessage.textContent = "";
    profileMessage.style.color = "red";

    try {
      const response = await fetch("/admin/update-profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username,
          email: email,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        profileMessage.style.color = "green";
        profileMessage.textContent = result.message;

        // Update displayed profile information
        document.getElementById("adminUsername").textContent = result.username;
        document.getElementById("adminEmail").textContent = result.email;

        // Update avatar
        document.querySelector(".profile-avatar").textContent = result.username
          .charAt(0)
          .toUpperCase();
      } else {
        profileMessage.textContent = result.message;
      }
    } catch (error) {
      console.error("Profile update error:", error);
      profileMessage.textContent = "Unable to connect to the server.";
    }
  });
}
// =====================================
// TOAST NOTIFICATION FUNCTION
// =====================================

function showToast(message, type = "success") {
  const toastContainer = document.getElementById("toastContainer");

  if (!toastContainer) return;

  const toast = document.createElement("div");

  toast.className = `toast ${type}`;
  toast.textContent = message;

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";

    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}
