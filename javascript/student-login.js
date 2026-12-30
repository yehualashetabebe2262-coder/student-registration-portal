// Handle Student Login
document
  .getElementById("studentLoginForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    const message = document.getElementById("loginMessage");

    message.textContent = "Logging in...";
    message.style.color = "blue";

    try {
      const response = await fetch("/student/login", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          username,
          password,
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

      if (result.must_change_password) {
        window.location.href = "student-change-password.html";
      } else {
        window.location.href = "student-dashboard.html";
      }
    } catch (error) {
      console.error("Student login error:", error);

      message.textContent =
        "Unable to connect to the server. Please try again.";

      message.style.color = "red";
    }
  });
