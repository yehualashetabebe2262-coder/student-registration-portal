console.log("JavaScript file loaded successfully!");
async function loadStudents() {
  const tbody = document.getElementById("studentTableBody");

  try {
    const response = await fetch("/students");

    if (!response.ok) {
      throw new Error("Failed to load students");
    }

    const students = await response.json();

    tbody.innerHTML = "";

    if (students.length === 0) {
      tbody.innerHTML = `
                <tr>
                    <td colspan="7">No students registered yet.</td>
                </tr>
            `;
      return;
    }

    students.forEach((student) => {
      const row = document.createElement("tr");

      const values = [
        student.university_id,
        `${student.first_name} ${student.middle_name || ""} ${student.last_name}`
          .replace(/\s+/g, " ")
          .trim(),
        student.department,
        student.program,
        student.year_level,
        student.phone,
        student.email,
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");

        cell.textContent = value ?? "";

        row.appendChild(cell);
      });

      tbody.appendChild(row);
    });
  } catch (error) {
    console.error("Loading error:", error);

    tbody.innerHTML = `
            <tr>
                <td colspan="7">Unable to load student records.</td>
            </tr>
        `;
  }
}

// Register student
document
  .getElementById("studentForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const msg = document.getElementById("msg");

    const student = {
      first_name: document.getElementById("first_name").value.trim(),
      middle_name: document.getElementById("middle_name").value.trim(),
      last_name: document.getElementById("last_name").value.trim(),
      gender: document.getElementById("gender").value,
      date_of_birth: document.getElementById("date_of_birth").value,
      phone: document.getElementById("phone").value.trim(),
      email: document.getElementById("email").value.trim(),
      department: document.getElementById("department").value,
      program: document.getElementById("program").value.trim(),
      year_level: document.getElementById("year_level").value,
      semester: document.getElementById("semester").value,
      academic_year: document.getElementById("academic_year").value.trim(),
      address: document.getElementById("address").value.trim(),
    };

    msg.style.color = "blue";
    msg.textContent = "Registering student...";

    try {
      const response = await fetch("/students", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(student),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed");
      }

      msg.style.color = "green";

      msg.textContent = `${data.message} University ID: ${data.university_id}`;

      document.getElementById("studentForm").reset();

      await loadStudents();
    } catch (error) {
      console.error("Registration error:", error);

      msg.style.color = "red";
      msg.textContent = error.message || "Server connection error.";
    }
  });

// Load students when page opens
window.addEventListener("DOMContentLoaded", loadStudents);
