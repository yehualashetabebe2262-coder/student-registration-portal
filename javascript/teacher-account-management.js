// Load registered teachers into the dropdown
async function loadTeachers() {
  const teacherSelect = document.getElementById("teacher_id");

  try {
    const response = await fetch("/teachers");

    if (!response.ok) {
      throw new Error("Failed to load teachers.");
    }

    const teachers = await response.json();

    teacherSelect.innerHTML = `
            <option value="">Select a Teacher</option>
        `;

    if (teachers.length === 0) {
      teacherSelect.innerHTML = `
                <option value="">No registered teachers found</option>
            `;
      return;
    }

    teachers.forEach((teacher) => {
      const option = document.createElement("option");

      option.value = teacher.teacher_id;

      option.textContent = `${teacher.first_name} ${teacher.last_name} (${teacher.employee_number})`;

      teacherSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Error loading teachers:", error);

    teacherSelect.innerHTML = `
            <option value="">Unable to load teachers</option>
        `;
  }
}

// Generate a teacher login account automatically
document
  .getElementById("teacherAccountForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const teacher_id = document.getElementById("teacher_id").value;

    const message = document.getElementById("accountMessage");

    const credentials = document.getElementById("generatedCredentials");

    credentials.style.display = "none";
    message.textContent = "";

    if (!teacher_id) {
      message.textContent = "Please select a teacher.";
      message.style.color = "red";
      return;
    }

    try {
      const response = await fetch("/teacher-accounts", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          teacher_id,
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

      document.getElementById("generatedUsername").textContent =
        result.username;

      document.getElementById("generatedPassword").textContent =
        result.temporary_password;

      credentials.style.display = "block";
    } catch (error) {
      console.error("Account creation error:", error);

      message.textContent = "Unable to create teacher account.";

      message.style.color = "red";
    }
  });

// Load teachers when the page opens
document.addEventListener("DOMContentLoaded", loadTeachers);
