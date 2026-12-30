// Store all student records
let allStudents = [];

let currentSort = {
  column: "",
  ascending: true,
};

// =====================================
// 1. LOAD DASHBOARD STATISTICS
// =====================================
async function loadDashboardStats() {
  document.getElementById("totalStudents").textContent = "...";
  document.getElementById("maleStudents").textContent = "...";
  document.getElementById("femaleStudents").textContent = "...";
  document.getElementById("totalGrades").textContent = "...";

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

    document.getElementById("totalGrades").textContent = stats.totalGrades ?? 0;
  } catch (error) {
    console.error("Dashboard statistics error:", error);

    document.getElementById("totalStudents").textContent = "—";
    document.getElementById("maleStudents").textContent = "—";
    document.getElementById("femaleStudents").textContent = "—";
    document.getElementById("totalGrades").textContent = "—";
  }
}

// =====================================
// 2. LOAD STUDENT RECORDS
// =====================================
async function loadDashboardStudents() {
  const tbody = document.getElementById("dashboardStudentTable");
  const gradeFilter = document.getElementById("departmentFilter");

  tbody.innerHTML = `
    <tr>
      <td colspan="7" style="text-align:center; padding:20px;">
        Loading student records, please wait...
      </td>
    </tr>
  `;

  try {
    const response = await fetch("/students");

    if (!response.ok) {
      throw new Error("Unable to load student records");
    }

    allStudents = await response.json();

    // Populate Grade dropdown
    const grades = [
      ...new Set(
        allStudents
          .map((student) => student.grade_number)
          .filter((grade) => grade !== null && grade !== undefined),
      ),
    ].sort((a, b) => Number(a) - Number(b));

    gradeFilter.innerHTML = '<option value="">All Grades</option>';

    grades.forEach((grade) => {
      const option = document.createElement("option");
      option.value = grade;
      option.textContent = `Grade ${grade}`;
      gradeFilter.appendChild(option);
    });

    displayStudents(allStudents);
  } catch (error) {
    console.error("Student loading error:", error);

    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding:20px;">
          Unable to load student records.
        </td>
      </tr>
    `;
  }
}

// =====================================
// 3. DISPLAY STUDENT RECORDS
// =====================================
function displayStudents(students) {
  const tbody = document.getElementById("dashboardStudentTable");

  tbody.innerHTML = "";

  if (students.length === 0) {
    const message =
      allStudents.length === 0
        ? "No students have been registered yet."
        : "No matching students found. Try another search or grade.";

    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="empty-state">
          <div class="empty-state-icon">📚</div>
          <h3>${allStudents.length === 0 ? "No Students Yet" : "No Results Found"}</h3>
          <p>${message}</p>
        </td>
      </tr>
    `;

    return;
  }

  students.forEach((student) => {
    const row = document.createElement("tr");

    const studentName =
      [student.first_name, student.middle_name, student.last_name]
        .filter(Boolean)
        .join(" ") || "Name unavailable";

    const values = [
      student.student_number || "Not available",
      studentName,
      student.grade_number ? `Grade ${student.grade_number}` : "Not available",
      student.section_name || "Not assigned",
      student.phone || "Not available",
      student.email || "Not available",
    ];

    // Student information columns
    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    // Action column
    const actionCell = document.createElement("td");
    actionCell.classList.add("action-cell");

    // View Profile
    const viewButton = document.createElement("button");
    viewButton.textContent = "View";
    viewButton.classList.add("view-btn");

    viewButton.addEventListener("click", () => {
      viewStudentProfile(student.id);
    });

    actionCell.appendChild(viewButton);

    // Edit Student
    const editButton = document.createElement("button");
    editButton.textContent = "Edit";
    editButton.classList.add("edit-btn");

    editButton.addEventListener("click", () => {
      window.location.href = `edit-student.html?id=${encodeURIComponent(student.id)}`;
    });

    actionCell.appendChild(editButton);

    // Delete Student
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.classList.add("delete-btn");

    deleteButton.addEventListener("click", () => {
      deleteStudent(student.id);
    });

    actionCell.appendChild(deleteButton);

    row.appendChild(actionCell);
    tbody.appendChild(row);
  });
}

// =====================================
// 4. SEARCH, FILTER AND SORT STUDENTS
// =====================================
function filterStudents() {
  const searchValue = document
    .getElementById("studentSearch")
    .value.toLowerCase()
    .trim();

  const selectedGrade = document.getElementById("departmentFilter").value;

  const filteredStudents = allStudents.filter((student) => {
    const studentName = [
      student.first_name,
      student.middle_name,
      student.last_name,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const studentNumber = (student.student_number || "").toLowerCase();

    const matchesSearch =
      studentName.includes(searchValue) || studentNumber.includes(searchValue);

    const matchesGrade =
      !selectedGrade || String(student.grade_number) === selectedGrade;

    return matchesSearch && matchesGrade;
  });

  // Apply sorting
  if (currentSort.column) {
    filteredStudents.sort((a, b) => {
      let valueA;
      let valueB;

      if (currentSort.column === "name") {
        valueA = [a.first_name, a.middle_name, a.last_name]
          .filter(Boolean)
          .join(" ");

        valueB = [b.first_name, b.middle_name, b.last_name]
          .filter(Boolean)
          .join(" ");
      } else {
        valueA = a[currentSort.column] ?? "";
        valueB = b[currentSort.column] ?? "";
      }

      if (currentSort.column === "grade_number") {
        return currentSort.ascending
          ? Number(valueA) - Number(valueB)
          : Number(valueB) - Number(valueA);
      }

      return currentSort.ascending
        ? String(valueA).localeCompare(String(valueB))
        : String(valueB).localeCompare(String(valueA));
    });
  }

  displayStudents(filteredStudents);
}

// =====================================
// 5. VIEW STUDENT PROFILE
// =====================================
function viewStudentProfile(studentId) {
  window.location.href = `profile.html?id=${encodeURIComponent(studentId)}`;
}

// =====================================
// 6. DELETE STUDENT
// =====================================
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

    showToast("Student deleted successfully!", "success");

    await loadDashboardStudents();
    await loadDashboardStats();
  } catch (error) {
    console.error("Delete student error:", error);

    showToast("Unable to delete student. Please try again.", "error");
  }
}

// =====================================
// 7. ADMIN LOGOUT
// =====================================
const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
  logoutButton.addEventListener("click", async function () {
    const confirmLogout = confirm("Are you sure you want to log out?");

    if (!confirmLogout) {
      return;
    }

    try {
      const response = await fetch("/admin/logout", {
        method: "POST",
      });

      const result = await response.json();

      if (response.ok) {
        alert(result.message);
        window.location.href = "/login.html";
      } else {
        alert(result.message || "Logout failed.");
      }
    } catch (error) {
      console.error("Logout error:", error);
      alert("Unable to connect to the server.");
    }
  });
}

// =====================================
// 8. DISPLAY ADMIN INFORMATION
// =====================================
async function loadAdminInfo() {
  try {
    const response = await fetch("/admin/me");

    if (!response.ok) {
      window.location.href = "/login.html";
      return;
    }

    const admin = await response.json();

    const adminWelcome = document.getElementById("adminWelcome");

    if (adminWelcome) {
      adminWelcome.textContent = `Welcome back, ${admin.username}!`;
    }
  } catch (error) {
    console.error("Error loading admin information:", error);
  }
}

// =====================================
// 9. EXPORT STUDENTS TO EXCEL
// =====================================
const exportExcelBtn = document.getElementById("exportExcelBtn");

if (exportExcelBtn) {
  exportExcelBtn.addEventListener("click", async function () {
    exportExcelBtn.textContent = "Exporting...";
    exportExcelBtn.disabled = true;

    try {
      const response = await fetch("/students/export-excel");

      if (!response.ok) {
        const result = await response.json();
        alert(result.message || "Excel export failed.");
        return;
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = "Student_Records.xlsx";

      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(downloadUrl);

      alert("Student records exported successfully!");
    } catch (error) {
      console.error("Excel export error:", error);
      alert("Unable to connect to the server.");
    } finally {
      exportExcelBtn.textContent = "Export to Excel";
      exportExcelBtn.disabled = false;
    }
  });
}

// =====================================
// 10. EXPORT STUDENTS TO PDF
// =====================================
const exportPdfBtn = document.getElementById("exportPdfBtn");

if (exportPdfBtn) {
  exportPdfBtn.addEventListener("click", async function () {
    exportPdfBtn.textContent = "Generating PDF...";
    exportPdfBtn.disabled = true;

    try {
      const response = await fetch("/students/export-pdf");

      if (!response.ok) {
        const result = await response.json();
        alert(result.message || "PDF export failed.");
        return;
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = "Student_Records.pdf";

      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(downloadUrl);

      alert("Student records exported to PDF successfully!");
    } catch (error) {
      console.error("PDF export error:", error);
      alert("Unable to connect to the server.");
    } finally {
      exportPdfBtn.textContent = "Export to PDF";
      exportPdfBtn.disabled = false;
    }
  });
}

// =====================================
// 11. TOAST NOTIFICATIONS
// =====================================
function showToast(message, type = "success") {
  const toastContainer = document.getElementById("toastContainer");

  if (!toastContainer) {
    alert(message);
    return;
  }

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";

    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}

// =====================================
// 12. SIDEBAR TOGGLE
// =====================================
const sidebarToggle = document.getElementById("sidebarToggle");
const adminSidebar = document.getElementById("adminSidebar");

if (sidebarToggle && adminSidebar) {
  sidebarToggle.addEventListener("click", function () {
    adminSidebar.classList.toggle("sidebar-open");
  });

  const sidebarLinks = document.querySelectorAll(".admin-sidebar-link");

  sidebarLinks.forEach((link) => {
    link.addEventListener("click", function () {
      if (window.innerWidth <= 768) {
        adminSidebar.classList.remove("sidebar-open");
      }
    });
  });
}

// =====================================
// 13. INITIALIZE DASHBOARD
// =====================================
document.addEventListener("DOMContentLoaded", function () {
  loadDashboardStats();
  loadDashboardStudents();
  loadAdminInfo();

  document
    .getElementById("studentSearch")
    .addEventListener("input", filterStudents);

  document
    .getElementById("departmentFilter")
    .addEventListener("change", filterStudents);

  document.querySelectorAll(".sortable").forEach((header) => {
    header.addEventListener("click", function () {
      const column = header.dataset.sort;

      if (currentSort.column === column) {
        currentSort.ascending = !currentSort.ascending;
      } else {
        currentSort.column = column;
        currentSort.ascending = true;
      }

      filterStudents();
    });
  });
});
