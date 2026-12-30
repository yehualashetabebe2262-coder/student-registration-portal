const loginForm = document.getElementById("loginForm");
const errorMessage = document.getElementById("errorMessage");
const loginButton = document.getElementById("loginButton");

loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  errorMessage.textContent = "";
  loginButton.disabled = true;
  loginButton.textContent = "Logging in...";

  try {
    const response = await fetch("/admin/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email,
        password: password,
      }),
    });

    const result = await response.json();

    if (response.ok) {
      window.location.href = "/dashboard.html";
    } else {
      errorMessage.textContent = result.message || "Login failed.";
    }
  } catch (error) {
    console.error("Login error:", error);
    errorMessage.textContent = "Unable to connect to the server.";
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Login";
  }
});
