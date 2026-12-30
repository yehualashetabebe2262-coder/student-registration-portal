// Ethiopian phone number validation
function normalizeEthiopianPhone(phone) {
  const number = phone.replace(/[\s-]/g, "");

  // Accept local format: 09XXXXXXXX or 07XXXXXXXX
  // Accept international format: +2519XXXXXXXX or +2517XXXXXXXX
  const validLocal = /^0[79]\d{8}$/;
  const validInternational = /^\+251[79]\d{8}$/;

  if (validLocal.test(number)) {
    return "+251" + number.substring(1);
  }

  if (validInternational.test(number)) {
    return number;
  }

  return null;
}
// Load all registered teachers
async function loadTeachers() {
  try {
    const response = await fetch("/teachers");

    if (!response.ok) {
      throw new Error("Failed to load teachers.");
    }

    const teachers = await response.json();

    const teachersContainer = document.getElementById("teachersContainer");

    teachersContainer.innerHTML = "";

    if (teachers.length === 0) {
      teachersContainer.innerHTML =
        "<p>No teachers have been registered yet.</p>";
      return;
    }

    teachers.forEach((teacher) => {
      const teacherDiv = document.createElement("div");
      teacherDiv.className = "teacher-item";

      const teacherName = document.createElement("h3");
      teacherName.textContent = `${teacher.first_name} ${teacher.middle_name || ""} ${teacher.last_name}`;

      const teacherInfo = document.createElement("p");
      teacherInfo.textContent = `Employee Number: ${teacher.employee_number} | Gender: ${teacher.gender}`;

      const teacherEmail = document.createElement("p");
      teacherEmail.textContent = `Email: ${teacher.email || "Not provided"}`;

      const teacherPhone = document.createElement("p");
      teacherPhone.textContent = `Phone: ${teacher.phone || "Not provided"}`;

      const teacherStatus = document.createElement("p");
      teacherStatus.textContent = `Employment Status: ${teacher.employment_status}`;

      const editButton = document.createElement("button");
      editButton.textContent = "Edit";
      editButton.type = "button";
      editButton.addEventListener("click", () => editTeacher(teacher));

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Delete";
      deleteButton.type = "button";
      deleteButton.addEventListener("click", () =>
        deleteTeacher(teacher.teacher_id),
      );

      teacherDiv.appendChild(teacherName);
      teacherDiv.appendChild(teacherInfo);
      teacherDiv.appendChild(teacherEmail);
      teacherDiv.appendChild(teacherPhone);
      teacherDiv.appendChild(teacherStatus);
      teacherDiv.appendChild(editButton);
      teacherDiv.appendChild(deleteButton);

      teachersContainer.appendChild(teacherDiv);
    });
  } catch (error) {
    console.error("Error loading teachers:", error);

    document.getElementById("teachersContainer").textContent =
      "Unable to load teachers.";
  }
}

// Register a new teacher
document
  .getElementById("teacherForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const rawPhone = document.getElementById("phone").value.trim();

    if (!rawPhone) {
      alert("Teacher phone number is required.");
      return;
    }

    const normalizedPhone = normalizeEthiopianPhone(rawPhone);

    if (!normalizedPhone) {
      alert(
        "Please enter a valid Ethiopian mobile number (09XXXXXXXX, 07XXXXXXXX, +2519XXXXXXXX, or +2517XXXXXXXX).",
      );
      return;
    }

    const teacherData = {
      employee_number: document.getElementById("employeeNumber").value.trim(),
      first_name: document.getElementById("firstName").value.trim(),
      middle_name: document.getElementById("middleName").value.trim(),
      last_name: document.getElementById("lastName").value.trim(),
      gender: document.getElementById("gender").value,
      date_of_birth: document.getElementById("dateOfBirth").value,
      email: document.getElementById("email").value.trim(),
      phone: normalizedPhone,
      address: document.getElementById("address").value.trim(),
      hire_date: document.getElementById("hireDate").value,
    };

    try {
      const response = await fetch("/teachers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(teacherData),
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.message || "Failed to register teacher.");
        return;
      }

      alert(result.message);

      document.getElementById("teacherForm").reset();

      await loadTeachers();
    } catch (error) {
      console.error("Error registering teacher:", error);
      alert("Something went wrong while registering the teacher.");
    }
  });

// Edit teacher information
async function editTeacher(teacher) {
  const employee_number = prompt("Employee Number:", teacher.employee_number);

  if (employee_number === null) return;

  const first_name = prompt("First Name:", teacher.first_name);

  if (first_name === null) return;

  const middle_name = prompt("Middle Name:", teacher.middle_name || "");

  if (middle_name === null) return;

  const last_name = prompt("Last Name:", teacher.last_name);

  if (last_name === null) return;

  const gender = prompt("Gender (Male or Female):", teacher.gender);

  if (gender === null) return;

  if (!["Male", "Female"].includes(gender)) {
    alert("Please enter Male or Female.");
    return;
  }

  const email = prompt("Email:", teacher.email || "");
  if (email === null) return;

  const phone = prompt("Phone:", teacher.phone || "");
  if (phone === null) return;

  const address = prompt("Address:", teacher.address || "");
  if (address === null) return;

  const hire_date = prompt(
    "Hire Date (YYYY-MM-DD):",
    teacher.hire_date ? String(teacher.hire_date).slice(0, 10) : "",
  );

  if (hire_date === null) return;

  const employment_status = prompt(
    "Employment Status (Active, Inactive, or Resigned):",
    teacher.employment_status,
  );

  if (employment_status === null) return;

  if (!employee_number.trim() || !first_name.trim() || !last_name.trim()) {
    alert("Employee number and teacher names are required.");
    return;
  }

  if (!["Active", "Inactive", "Resigned"].includes(employment_status)) {
    alert("Invalid employment status.");
    return;
  }

  try {
    const response = await fetch(`/teachers/${teacher.teacher_id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        employee_number,
        first_name,
        middle_name,
        last_name,
        gender,
        date_of_birth: teacher.date_of_birth
          ? String(teacher.date_of_birth).slice(0, 10)
          : null,
        email,
        phone,
        address,
        hire_date,
        employment_status,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      alert(result.message || "Failed to update teacher.");
      return;
    }

    alert(result.message);

    await loadTeachers();
  } catch (error) {
    console.error("Error updating teacher:", error);
    alert("Something went wrong while updating teacher information.");
  }
}

// Delete a teacher
async function deleteTeacher(teacherId) {
  const confirmed = confirm("Are you sure you want to delete this teacher?");

  if (!confirmed) return;

  try {
    const response = await fetch(`/teachers/${teacherId}`, {
      method: "DELETE",
    });

    const result = await response.json();

    if (!response.ok) {
      alert(result.message || "Failed to delete teacher.");
      return;
    }

    alert(result.message);

    await loadTeachers();
  } catch (error) {
    console.error("Error deleting teacher:", error);
    alert("Something went wrong while deleting the teacher.");
  }
}

// Initialize Teacher Management page
document.addEventListener("DOMContentLoaded", function () {
  loadTeachers();
});
