// Handle Teacher Password Change
document
  .getElementById("teacherChangePasswordForm")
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

    // Check minimum password length
    if (newPassword.length < 8) {
      message.textContent =
        "Your new password must contain at least 8 characters.";

      message.style.color = "red";
      return;
    }

    try {
      const response = await fetch("/teacher/change-password", {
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

      document.getElementById("teacherChangePasswordForm").reset();
    } catch (error) {
      console.error("Password change error:", error);

      message.textContent = "Unable to connect to the server.";

      message.style.color = "red";
    }
  });
