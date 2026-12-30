// Handle Student Password Change
document
  .getElementById("studentChangePasswordForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const currentPassword = document.getElementById("currentPassword").value;

    const newPassword = document.getElementById("newPassword").value;

    const confirmPassword = document.getElementById("confirmPassword").value;

    const message = document.getElementById("passwordMessage");

    // Check whether new passwords match
    if (newPassword !== confirmPassword) {
      message.textContent = "New passwords do not match.";
      message.style.color = "red";
      return;
    }

    message.textContent = "Updating password...";
    message.style.color = "blue";

    try {
      const response = await fetch("/student/change-password", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        message.textContent = result.message;
        message.style.color = "red";
        return;
      }

      message.textContent = result.message;
      message.style.color = "green";

      // Redirect to student dashboard
      setTimeout(() => {
        window.location.href = "student-dashboard.html";
      }, 1500);
    } catch (error) {
      console.error("Student password change error:", error);

      message.textContent =
        "Unable to connect to the server. Please try again.";

      message.style.color = "red";
    }
  });
