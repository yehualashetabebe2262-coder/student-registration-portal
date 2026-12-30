// Handle Teacher Login
document
  .getElementById("teacherLoginForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    const message = document.getElementById("loginMessage");

    message.textContent = "Logging in...";
    message.style.color = "blue";

    try {
      const response = await fetch("/teacher/login", {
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
        window.location.href = "teacher-change-password.html";
      } else {
        window.location.href = "teacher-dashboard.html";
      }
    } catch (error) {
      console.error("Teacher login error:", error);

      message.textContent =
        "Unable to connect to the server. Please try again.";

      message.style.color = "red";
    }
  });
