console.log("Student Account Management loaded successfully!");

// =====================================
// 1. LOAD REGISTERED STUDENTS
// =====================================

async function loadStudents() {
  const studentSelect = document.getElementById("student_id");

  try {
    const response = await fetch("/students");

    if (!response.ok) {
      throw new Error("Failed to load students");
    }

    const students = await response.json();

    studentSelect.innerHTML = '<option value="">Select Student</option>';

    if (students.length === 0) {
      studentSelect.innerHTML =
        '<option value="">No registered students available</option>';
      return;
    }

    students.forEach((student) => {
      const option = document.createElement("option");

      option.value = student.id;

      option.textContent = `${student.student_number} - ${student.first_name} ${student.last_name} (Grade ${student.grade_number})`;

      studentSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Student loading error:", error);

    studentSelect.innerHTML =
      '<option value="">Unable to load students</option>';
  }
}

// =====================================
// 2. GENERATE STUDENT ACCOUNT
// =====================================

document
  .getElementById("studentAccountForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const studentId = document.getElementById("student_id").value;

    const message = document.getElementById("accountMessage");

    const credentials = document.getElementById("generatedCredentials");

    const username = document.getElementById("generatedUsername");

    const password = document.getElementById("generatedPassword");

    credentials.style.display = "none";

    message.textContent = "Generating student account...";

    try {
      const response = await fetch("/student-accounts", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          student_id: studentId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Account generation failed");
      }

      message.textContent = "Student account generated successfully!";

      username.textContent = data.username;

      password.textContent = data.temporary_password;

      credentials.style.display = "block";
    } catch (error) {
      console.error("Account generation error:", error);

      message.textContent = error.message;
    }
  });

// =====================================
// 3. LOAD STUDENTS WHEN PAGE OPENS
// =====================================

document.addEventListener("DOMContentLoaded", loadStudents);
// =====================================
// RESET STUDENT PASSWORD
// =====================================

const resetStudentPasswordButton = document.getElementById(
  "resetStudentPasswordButton",
);

resetStudentPasswordButton.addEventListener("click", async function () {
  const studentId = document.getElementById("student_id").value;

  if (!studentId) {
    alert("Please select a student first.");
    return;
  }

  const confirmed = window.confirm(
    "Reset this student's password? The old password will stop working.",
  );

  if (!confirmed) {
    return;
  }

  const resetMessage = document.getElementById("resetMessage");
  const resetCredentials = document.getElementById("resetCredentials");
  const resetTemporaryPassword = document.getElementById(
    "resetTemporaryPassword",
  );

  resetCredentials.style.display = "none";
  resetMessage.textContent = "Resetting password...";

  try {
    const response = await fetch("/student-accounts/reset-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        student_id: studentId,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Password reset failed.");
    }

    resetMessage.textContent = data.message;
    resetTemporaryPassword.textContent = data.temporary_password;
    resetCredentials.style.display = "block";
  } catch (error) {
    resetMessage.textContent = error.message;
  }
});
