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

  let endpoint;
  let dashboard;

  if (email.includes("@")) {
    endpoint = "/admin/login";
    dashboard = "/dashboard.html";
  } else if (email.startsWith("HSRP-EMP")) {
    endpoint = "/teacher/login";
    dashboard = "/teacher-dashboard.html";
  } else if (email.startsWith("HSRP-STU")) {
    endpoint = "/student/login";
    dashboard = "/student-dashboard.html";
  } else {
    errorMessage.textContent = "Enter a valid email address or username.";
    loginButton.disabled = false;
    loginButton.textContent = "Login";
    return;
  }

  try {
    const loginData = {
      password: password,
    };

    if (endpoint === "/admin/login") {
      loginData.email = email;
    } else {
      loginData.username = email;
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(loginData),
    });

    const result = await response.json();

    if (response.ok) {
      window.location.href = dashboard;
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
