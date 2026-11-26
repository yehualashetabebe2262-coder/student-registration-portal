// Store all student records
let allStudents = [];

// =====================================
// 1. LOAD DASHBOARD STATISTICS
// =====================================
async function loadDashboardStats() {
  try {
    const response = await fetch("/dashboard-stats");

    if (!response.ok) {
      throw new Error("Unable to load statistics");
    }

    const stats = await response.json();

    document.getElementById("totalStudents").textContent =
      stats.totalStudents ?? 0;

    document.getElementById("maleStudents").textContent =
      stats.maleStudents ?? 0;

    document.getElementById("femaleStudents").textContent =
      stats.femaleStudents ?? 0;

    document.getElementById("totalDepartments").textContent =
      stats.totalDepartments ?? 0;
  } catch (error) {
    console.error("Dashboard statistics error:", error);
  }
}

// =====================================
// 2. LOAD STUDENT RECORDS
// =====================================
async function loadDashboardStudents() {
  const tbody = document.getElementById("dashboardStudentTable");
  const searchInput = document.getElementById("studentSearch");
  const departmentFilter = document.getElementById("departmentFilter");

  try {
    const response = await fetch("/students");

    if (!response.ok) {
      throw new Error("Unable to load student records");
    }

    allStudents = await response.json();

    // Populate department dropdown
    const departments = [
      ...new Set(
        allStudents.map((student) => student.department).filter(Boolean),
      ),
    ].sort();

    departmentFilter.innerHTML = '<option value="">All Departments</option>';

    departments.forEach((department) => {
      const option = document.createElement("option");
      option.value = department;
      option.textContent = department;
      departmentFilter.appendChild(option);
    });

    // Search and filter event listeners
    searchInput.addEventListener("input", filterStudents);
    departmentFilter.addEventListener("change", filterStudents);

    // Display all students initially
    displayStudents(allStudents);
  } catch (error) {
    console.error("Student loading error:", error);

    tbody.innerHTML = `
            <tr>
                <td colspan="7">Unable to load student records.</td>
            </tr>
        `;
  }
}

// =====================================
// 3. SEARCH AND FILTER STUDENTS
// =====================================
function filterStudents() {
  const searchValue = document
    .getElementById("studentSearch")
    .value.toLowerCase()
    .trim();

  const selectedDepartment = document.getElementById("departmentFilter").value;

  const filteredStudents = allStudents.filter((student) => {
    const studentName =
      [student.first_name, student.middle_name, student.last_name]
        .filter(Boolean)
        .join(" ") ||
      student.name ||
      "";

    const matchesSearch =
      studentName.toLowerCase().includes(searchValue) ||
      (student.university_id || "").toLowerCase().includes(searchValue);

    const matchesDepartment =
      !selectedDepartment || student.department === selectedDepartment;

    return matchesSearch && matchesDepartment;
  });

  displayStudents(filteredStudents);
}

// =====================================
// 4. DISPLAY STUDENT RECORDS
// =====================================
function displayStudents(students) {
  const tbody = document.getElementById("dashboardStudentTable");

  tbody.innerHTML = "";

  if (students.length === 0) {
    tbody.innerHTML = `
            <tr>
                <td colspan="7">No matching students found.</td>
            </tr>
        `;
    return;
  }

  students.forEach((student) => {
    const row = document.createElement("tr");

    const studentName =
      [student.first_name, student.middle_name, student.last_name]
        .filter(Boolean)
        .join(" ") ||
      student.name ||
      "Name unavailable";

    const values = [
      student.university_id || "Not available",
      studentName,
      student.department || "Not available",
      student.program || "Not available",
      student.year_level ?? "Not available",
      student.phone || "Not available",
      student.email || "Not available",
    ];

    // Add student information columns
    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    // Add Action column
    const actionCell = document.createElement("td");

    const viewButton = document.createElement("button");
    viewButton.textContent = "View Profile";
    viewButton.classList.add("view-btn");

    viewButton.addEventListener("click", () => {
      viewStudentProfile(student.student_id);
    });

    actionCell.appendChild(viewButton);
    // Delete Student button
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.classList.add("delete-btn");

    deleteButton.addEventListener("click", () => {
      deleteStudent(student.student_id);
    });

    actionCell.appendChild(deleteButton);
    row.appendChild(actionCell);

    tbody.appendChild(row);
  });
}

// =====================================
// 5. LOAD DASHBOARD WHEN PAGE OPENS
// =====================================
document.addEventListener("DOMContentLoaded", () => {
  loadDashboardStats();
  loadDashboardStudents();
});
// View student profile
function viewStudentProfile(studentId) {
  window.location.href = `profile.html?id=${encodeURIComponent(studentId)}`;
}
// Delete Student Function
async function deleteStudent(studentId) {
  const confirmDelete = confirm(
    "Are you sure you want to delete this student?",
  );

  if (!confirmDelete) {
    return;
  }

  try {
    const response = await fetch(`/students/${studentId}`, {
      method: "DELETE",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to delete student.");
    }

    alert("Student deleted successfully!");

    loadStudents();
    loadDashboardStats();
  } catch (error) {
    console.error("Delete student error:", error);
    alert("Unable to delete student. Please try again.");
  }
}
