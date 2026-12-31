// Ethiopian phone number validation
function normalizeEthiopianPhone(phone) {
  const number = phone.replace(/[\s-]/g, "");

  if (/^0[79]\d{8}$/.test(number)) {
    return "+251" + number.substring(1);
  }

  if (/^\+251[79]\d{8}$/.test(number)) {
    return number;
  }

  return null;
}

// Teacher management styles
const teacherStyles = document.createElement("style");

teacherStyles.textContent = `
  .teacher-toolbar {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    margin: 20px 0;
  }

  .teacher-toolbar input,
  .teacher-toolbar select {
    padding: 12px;
    border: 1px solid #ccc;
    border-radius: 8px;
    flex: 1;
    min-width: 180px;
  }

  .teacher-table-wrapper {
    width: 100%;
    overflow-x: auto;
  }

  .teacher-table {
    width: 100%;
    border-collapse: collapse;
    background: white;
  }

  .teacher-table th,
  .teacher-table td {
    padding: 13px;
    border-bottom: 1px solid #eee;
    text-align: left;
  }

  .teacher-table th {
    background: #f1f5f9;
    color: #263445;
  }

  .teacher-table tr:hover {
    background: #f8fafc;
  }

  .teacher-badge {
    padding: 5px 10px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: bold;
  }

  .teacher-active {
    background: #dcfce7;
    color: #166534;
  }

  .teacher-inactive {
    background: #fef3c7;
    color: #92400e;
  }

  .teacher-resigned {
    background: #fee2e2;
    color: #991b1b;
  }

  .teacher-actions {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .teacher-actions button {
    padding: 7px 10px;
    border: none;
    border-radius: 5px;
    cursor: pointer;
  }

  .teacher-view { background: #dbeafe; }
  .teacher-edit { background: #fef3c7; }
  .teacher-delete { background: #fee2e2; }

  .teacher-pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    margin-top: 18px;
    flex-wrap: wrap;
  }

  .teacher-pagination button {
    padding: 8px 15px;
    border: none;
    border-radius: 6px;
    cursor: pointer;
  }

  .teacher-pagination button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  @media (max-width: 700px) {
    .teacher-table,
    .teacher-table tbody,
    .teacher-table tr,
    .teacher-table td {
      display: block;
      width: 100%;
    }

    .teacher-table thead {
      display: none;
    }

    .teacher-table tr {
      margin-bottom: 15px;
      border: 1px solid #ddd;
      border-radius: 10px;
      padding: 10px;
    }

    .teacher-table td {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 9px;
      overflow-wrap: anywhere;
    }

    .teacher-table td::before {
      content: attr(data-label);
      font-weight: bold;
      flex-shrink: 0;
    }

    .teacher-actions {
      justify-content: flex-end;
    }
  }
    .teacher-details-dialog {
  width: min(500px, 90%);
  max-height: 85vh;
  overflow-y: auto;
  padding: 25px;
  border: none;
  border-radius: 14px;
  box-shadow: 0 10px 35px rgba(0,0,0,0.25);
}

.teacher-details-dialog::backdrop {
  background: rgba(0,0,0,0.6);
}

.teacher-details-dialog h2 {
  margin-top: 0;
  color: #1e40af;
  border-bottom: 2px solid #e5e7eb;
  padding-bottom: 12px;
}

.teacher-details-dialog p {
  padding: 9px 0;
  border-bottom: 1px solid #eee;
  overflow-wrap: anywhere;
}

.teacher-details-dialog button {
  background: #2563eb;
  color: white;
  padding: 10px 22px;
  border: none;
  border-radius: 7px;
  cursor: pointer;
  margin-top: 15px;
}
`;

document.head.appendChild(teacherStyles);

let allTeachers = [];
let currentPage = 1;
const teachersPerPage = 5;

// Load all registered teachers
async function loadTeachers() {
  const container = document.getElementById("teachersContainer");

  try {
    container.textContent = "Loading teachers...";

    const response = await fetch("/teachers");

    if (!response.ok) {
      throw new Error("Failed to load teachers.");
    }

    allTeachers = await response.json();

    currentPage = 1;
    function showTeacherDetails(teacher) {
      const fullName = [
        teacher.first_name,
        teacher.middle_name,
        teacher.last_name,
      ]
        .filter(Boolean)
        .join(" ");

      const dialog = document.createElement("dialog");
      dialog.className = "teacher-details-dialog";

      const title = document.createElement("h2");
      title.textContent = "Teacher Details";

      const details = [
        ["Full Name", fullName],
        ["Employee Number", teacher.employee_number],
        ["Gender", teacher.gender],
        ["Date of Birth", teacher.date_of_birth || "Not provided"],
        ["Email", teacher.email || "Not provided"],
        ["Phone", teacher.phone || "Not provided"],
        ["Address", teacher.address || "Not provided"],
        ["Hire Date", teacher.hire_date || "Not provided"],
        ["Employment Status", teacher.employment_status],
      ];

      dialog.appendChild(title);

      details.forEach(([label, value]) => {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");

        strong.textContent = label + ": ";
        paragraph.append(strong, document.createTextNode(String(value)));

        dialog.appendChild(paragraph);
      });

      const closeButton = document.createElement("button");
      closeButton.textContent = "Close";
      closeButton.type = "button";
      closeButton.onclick = () => dialog.close();

      dialog.appendChild(closeButton);

      document.body.appendChild(dialog);

      dialog.addEventListener("close", () => dialog.remove());

      dialog.showModal();
    }

    renderTeachers();
  } catch (error) {
    console.error("Error loading teachers:", error);
    container.textContent = "Unable to load teachers.";
  }
}

// Display teacher management table
function renderTeachers() {
  const container = document.getElementById("teachersContainer");

  const search =
    document.getElementById("teacherSearch")?.value.toLowerCase() || "";

  const statusFilter =
    document.getElementById("teacherStatusFilter")?.value || "";

  const filteredTeachers = allTeachers.filter((teacher) => {
    const name =
      `${teacher.first_name} ${teacher.middle_name || ""} ${teacher.last_name}`.toLowerCase();

    const matchesSearch =
      name.includes(search) ||
      String(teacher.employee_number).toLowerCase().includes(search) ||
      String(teacher.email || "")
        .toLowerCase()
        .includes(search);

    const matchesStatus =
      !statusFilter || teacher.employment_status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTeachers.length / teachersPerPage),
  );

  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * teachersPerPage;

  const pageTeachers = filteredTeachers.slice(start, start + teachersPerPage);

  container.innerHTML = `
    <div style="display:flex;gap:15px;flex-wrap:wrap;margin-bottom:15px;">
      <div><strong>Total Teachers:</strong> ${allTeachers.length}</div>
      <div><strong>Showing:</strong> ${filteredTeachers.length}</div>
    </div>

    <div class="teacher-toolbar">
      <input
        type="search"
        id="teacherSearch"
        placeholder="Search by name, employee number or email..."
      >

      <select id="teacherStatusFilter">
        <option value="">All Employment Statuses</option>
        <option value="Active">Active</option>
        <option value="Inactive">Inactive</option>
        <option value="Resigned">Resigned</option>
      </select>
    </div>

    <div class="teacher-table-wrapper">
      <table class="teacher-table">
        <thead>
          <tr>
            <th>Employee No.</th>
            <th>Teacher Name</th>
            <th>Gender</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="teacherTableBody"></tbody>
      </table>
    </div>

    <div class="teacher-pagination">
      <span id="teacherPageInfo"></span>

      <div>
        <button type="button" id="teacherPrevious">Previous</button>
        <button type="button" id="teacherNext">Next</button>
      </div>
    </div>
  `;

  // Restore search and filter values
  document.getElementById("teacherSearch").value = search;
  document.getElementById("teacherStatusFilter").value = statusFilter;

  const tbody = document.getElementById("teacherTableBody");

  if (pageTeachers.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 7;
    cell.textContent = "No matching teachers found.";
    row.appendChild(cell);
    tbody.appendChild(row);
  }

  pageTeachers.forEach((teacher) => {
    const row = document.createElement("tr");

    const fullName =
      `${teacher.first_name} ${teacher.middle_name || ""} ${teacher.last_name}`
        .replace(/\s+/g, " ")
        .trim();

    const statusClass =
      teacher.employment_status === "Active"
        ? "teacher-active"
        : teacher.employment_status === "Inactive"
          ? "teacher-inactive"
          : "teacher-resigned";

    const values = [
      ["Employee No.", teacher.employee_number],
      ["Teacher Name", fullName],
      ["Gender", teacher.gender],
      ["Email", teacher.email || "Not provided"],
      ["Phone", teacher.phone || "Not provided"],
    ];

    values.forEach(([label, value]) => {
      const cell = document.createElement("td");
      cell.dataset.label = label;
      cell.textContent = value;
      row.appendChild(cell);
    });

    const statusCell = document.createElement("td");
    statusCell.dataset.label = "Status";

    const badge = document.createElement("span");
    badge.className = `teacher-badge ${statusClass}`;
    badge.textContent = teacher.employment_status;

    statusCell.appendChild(badge);
    row.appendChild(statusCell);

    const actionCell = document.createElement("td");
    actionCell.dataset.label = "Actions";

    const actions = document.createElement("div");
    actions.className = "teacher-actions";

    const viewButton = document.createElement("button");
    viewButton.type = "button";
    viewButton.className = "teacher-view";
    viewButton.textContent = "View";

    viewButton.addEventListener("click", () => {
      showTeacherDetails(teacher);
    });

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "teacher-edit";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => editTeacher(teacher));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "teacher-delete";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () =>
      deleteTeacher(teacher.teacher_id),
    );

    const resetButton = document.createElement("button");
    resetButton.type = "button";
    resetButton.textContent = "Reset Password";
    resetButton.className = "teacher-edit";

    resetButton.addEventListener("click", () => {
      resetTeacherPassword(teacher.teacher_id);
    });

    actions.append(viewButton, editButton, deleteButton, resetButton);
    actionCell.appendChild(actions);
    row.appendChild(actionCell);

    tbody.appendChild(row);
  });

  document.getElementById("teacherPageInfo").textContent =
    `Page ${currentPage} of ${totalPages}`;

  document.getElementById("teacherPrevious").disabled = currentPage === 1;

  document.getElementById("teacherNext").disabled = currentPage === totalPages;

  document.getElementById("teacherSearch").addEventListener("input", () => {
    currentPage = 1;
    renderTeachers();
  });

  document
    .getElementById("teacherStatusFilter")
    .addEventListener("change", () => {
      currentPage = 1;
      renderTeachers();
    });

  document.getElementById("teacherPrevious").addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderTeachers();
    }
  });

  document.getElementById("teacherNext").addEventListener("click", () => {
    if (currentPage < totalPages) {
      currentPage++;
      renderTeachers();
    }
  });
}

// Register a new teacher
document
  .getElementById("teacherForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const rawPhone = document.getElementById("phone").value.trim();
    const normalizedPhone = normalizeEthiopianPhone(rawPhone);

    if (!normalizedPhone) {
      alert("Please enter a valid Ethiopian mobile number.");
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
      employment_status: document.getElementById("employmentStatus").value,
    };

    try {
      const response = await fetch("/teachers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
      console.error(error);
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

  const normalizedPhone = normalizeEthiopianPhone(phone);

  if (!normalizedPhone) {
    alert("Please enter a valid Ethiopian mobile number.");
    return;
  }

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
      headers: { "Content-Type": "application/json" },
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
        phone: normalizedPhone,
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
    console.error(error);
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
    console.error(error);
    alert("Something went wrong while deleting the teacher.");
  }
}

// Initialize Teacher Management
document.addEventListener("DOMContentLoaded", loadTeachers);

function showTeacherDetails(teacher) {
  const fullName = [teacher.first_name, teacher.middle_name, teacher.last_name]
    .filter(Boolean)
    .join(" ");

  const dialog = document.createElement("dialog");

  dialog.className = "teacher-details-dialog";

  dialog.innerHTML = `
    <h2>Teacher Details</h2>
    <p><strong>Full Name:</strong> ${fullName}</p>
    <p><strong>Employee Number:</strong> ${teacher.employee_number}</p>
    <p><strong>Gender:</strong> ${teacher.gender}</p>
    <p><strong>Email:</strong> ${teacher.email || "Not provided"}</p>
    <p><strong>Phone:</strong> ${teacher.phone || "Not provided"}</p>
    <p><strong>Address:</strong> ${teacher.address || "Not provided"}</p>
    <p><strong>Employment Status:</strong> ${teacher.employment_status}</p>
    <button type="button" id="closeTeacherDialog">Close</button>
  `;

  document.body.appendChild(dialog);

  dialog.querySelector("#closeTeacherDialog").addEventListener("click", () => {
    dialog.close();
  });

  dialog.addEventListener("close", () => dialog.remove());

  dialog.showModal();
}

async function resetTeacherPassword(teacherId) {
  const confirmed = confirm(
    "Are you sure you want to reset this teacher's password?",
  );

  if (!confirmed) return;

  try {
    const response = await fetch(`/teachers/${teacherId}/reset-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Password reset failed.");
      return;
    }

    alert(
      `Password reset successfully!\n\nTemporary password: ${data.temporary_password}\n\nThe teacher must change it after login.`,
    );
  } catch (error) {
    console.error("Password reset error:", error);
    alert("Unable to reset password. Please try again.");
  }
}
