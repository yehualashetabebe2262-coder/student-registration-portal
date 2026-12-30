// Load Teacher Dashboard Information
async function loadTeacherDashboard() {
  const teacherProfile = document.getElementById("teacherProfile");
  const assignedClasses = document.getElementById("assignedClasses");
  const assignedSubjects = document.getElementById("assignedSubjects");
  const marksAssignmentSelect = document.getElementById(
    "marksAssignmentSelect",
  );
  marksAssignmentSelect.addEventListener("change", async () => {
    const assignmentId = marksAssignmentSelect.value;

    if (!assignmentId) {
      document.getElementById("marksStudentList").innerHTML =
        "<p>Please select an assigned class and subject to load students.</p>";
      return;
    }

    await loadAssignedStudents(assignmentId);
  });

  try {
    const response = await fetch("/teacher/dashboard-data");

    const result = await response.json();

    if (!response.ok) {
      teacherProfile.innerHTML = `
                <p style="color: red;">${result.message}</p>
            `;

      return;
    }

    // Display teacher information
    const teacher = result.teacher;

    const fullName = [
      teacher.first_name,
      teacher.middle_name,
      teacher.last_name,
    ]
      .filter(Boolean)
      .join(" ");

    teacherProfile.innerHTML = `
            <p><strong>Name:</strong> ${fullName}</p>
            <p><strong>Employee Number:</strong> ${teacher.employee_number}</p>
            <p><strong>Email:</strong> ${teacher.email || "Not provided"}</p>
            <p><strong>Phone:</strong> ${teacher.phone || "Not provided"}</p>
        `;

    // Display assigned classes
    if (result.assignments.length === 0) {
      assignedClasses.innerHTML = `
                <p>No classes have been assigned to you yet.</p>
            `;

      assignedSubjects.innerHTML = `
                <p>No subjects have been assigned to you yet.</p>
            `;
    } else {
      assignedClasses.innerHTML = "";

      assignedSubjects.innerHTML = "";

      result.assignments.forEach((assignment) => {
        const option = document.createElement("option");

        option.value = assignment.assignment_id;

        option.textContent = `${assignment.subject_name} - Grade ${assignment.grade_number}, Section ${assignment.section_name} - ${assignment.semester_name}, ${assignment.year_name}`;

        marksAssignmentSelect.appendChild(option);
        console.log("Teacher assignment:", assignment);
        const classItem = document.createElement("p");

        classItem.textContent = `Grade ${assignment.grade_number} - Section ${assignment.section_name}`;

        assignedClasses.appendChild(classItem);

        const subjectItem = document.createElement("p");

        subjectItem.textContent = `${assignment.subject_name} (${assignment.subject_code}) - Grade ${assignment.grade_number}, Section ${assignment.section_name} - ${assignment.semester_name}, ${assignment.year_name}`;

        assignedSubjects.appendChild(subjectItem);
      });
    }
  } catch (error) {
    console.error("Teacher dashboard error:", error);

    teacherProfile.innerHTML = `
            <p style="color: red;">Unable to connect to the server.</p>
        `;
  }
}
// Load students and display the marks-entry table
async function loadAssignedStudents(assignmentId) {
  const marksStudentList = document.getElementById("marksStudentList");

  marksStudentList.innerHTML = "<p>Loading students and assessments...</p>";

  try {
    const [studentsResponse, componentsResponse, marksResponse] =
      await Promise.all([
        fetch(`/teacher/assignments/${assignmentId}/students`),
        fetch(`/teacher/assignments/${assignmentId}/assessment-components`),
        fetch(`/teacher/assignments/${assignmentId}/marks`),
      ]);

    const students = await studentsResponse.json();
    const components = await componentsResponse.json();
    const savedMarks = await marksResponse.json();

    if (!studentsResponse.ok) {
      throw new Error(students.message || "Failed to load students.");
    }

    if (!componentsResponse.ok) {
      throw new Error(components.message || "Failed to load assessments.");
    }
    if (!marksResponse.ok)
      throw new Error(savedMarks.message || "Failed to load saved marks.");

    if (students.length === 0) {
      marksStudentList.innerHTML =
        "<p>No enrolled students found in this class.</p>";
      return;
    }

    if (components.length === 0) {
      marksStudentList.innerHTML =
        "<p>No assessment components configured for this assignment.</p>";
      return;
    }
    // Create a lookup for previously saved marks
    const savedMarksMap = new Map();

    savedMarks.forEach((mark) => {
      const key = `${mark.student_academic_history_id}-${mark.assessment_component_id}`;

      savedMarksMap.set(key, mark.marks_obtained);
    });

    let tableHTML = `
      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Student Number</th>
              <th>Student Name</th>
    `;

    components.forEach((component) => {
      tableHTML += `
        <th>
          ${component.component_name}
          (${Number(component.weight_percentage)}%)
        </th>
      `;
    });

    tableHTML += `
              <th>Weighted Total</th>
            </tr>
          </thead>
          <tbody>
    `;

    students.forEach((student) => {
      const fullName = [
        student.first_name,
        student.middle_name,
        student.last_name,
      ]
        .filter(Boolean)
        .join(" ");

      tableHTML += `
        <tr>
          <td>${student.student_number}</td>
          <td>${fullName}</td>
      `;

      components.forEach((component) => {
        const savedMark = savedMarksMap.get(
          `${student.student_academic_history_id}-${component.id}`,
        );

        tableHTML += `
    <td>
      <input
        type="number"
        class="marks-input"
        data-student-history-id="${student.student_academic_history_id}"
        data-component-id="${component.id}"
        data-weight-percentage="${component.weight_percentage}"
        min="0"
        max="${component.weight_percentage}"
        step="0.01"
        placeholder="0–${component.weight_percentage}"
        value="${savedMark !== undefined ? savedMark : ""}"
      >
    </td>
  `;
      });

      tableHTML += `
          <td class="weighted-total">—</td>
        </tr>
      `;
    });

    tableHTML += `
          </tbody>
        </table>
      </div>
    `;

    marksStudentList.innerHTML = tableHTML;
    // Calculate totals for previously saved marks
    marksStudentList.querySelectorAll("tbody tr").forEach((row) => {
      calculateWeightedTotal(row);
    });
    // Automatically calculate weighted total when marks change
    marksStudentList.querySelectorAll(".marks-input").forEach((input) => {
      input.addEventListener("input", () => {
        const maximumMarks = Number(input.max);

        if (Number(input.value) > maximumMarks) {
          input.value = maximumMarks;
        }

        if (Number(input.value) < 0) {
          input.value = 0;
        }

        const studentRow = input.closest("tr");
        calculateWeightedTotal(studentRow);
      });
    });
  } catch (error) {
    console.error("Error loading marks-entry table:", error);

    marksStudentList.innerHTML =
      "<p>Could not load the marks-entry table. Please try again.</p>";
  }
}
// Calculate total marks by simple addition
function calculateWeightedTotal(studentRow) {
  const inputs = studentRow.querySelectorAll(".marks-input");

  let total = 0;
  let allMarksEntered = true;

  inputs.forEach((input) => {
    if (input.value.trim() === "") {
      allMarksEntered = false;
      return;
    }

    total += Number(input.value);
  });

  const totalCell = studentRow.querySelector(".weighted-total");

  if (!allMarksEntered) {
    totalCell.textContent = "—";
    return;
  }

  totalCell.textContent = total.toFixed(2) + " / 100";
}
// Save marks entered by the teacher
async function saveTeacherMarks() {
  const assignmentId = document.getElementById("marksAssignmentSelect").value;

  const message = document.getElementById("marksSaveMessage");
  const saveButton = document.getElementById("saveMarksBtn");

  if (!assignmentId) {
    message.textContent = "Please select a class and subject.";
    return;
  }

  const inputs = document.querySelectorAll("#marksStudentList .marks-input");

  if (inputs.length === 0) {
    message.textContent = "No student marks to save.";
    return;
  }

  const marks = [];

  for (const input of inputs) {
    const value = input.value.trim();
    const maximum = Number(input.max);

    if (value === "") {
      message.textContent = "Please enter all assessment marks.";
      input.focus();
      return;
    }

    if (
      !Number.isFinite(Number(value)) ||
      Number(value) < 0 ||
      Number(value) > maximum
    ) {
      message.textContent = "Please enter valid marks.";
      input.focus();
      return;
    }

    marks.push({
      student_academic_history_id: Number(input.dataset.studentHistoryId),
      assessment_component_id: Number(input.dataset.componentId),
      marks_obtained: Number(value),
    });
  }

  try {
    saveButton.disabled = true;
    message.textContent = "Saving marks...";

    const response = await fetch(`/teacher/assignments/${assignmentId}/marks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ marks }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Failed to save marks.");
    }

    message.textContent = "Marks saved successfully!";
  } catch (error) {
    console.error("Error saving marks:", error);
    message.textContent = error.message;
  } finally {
    saveButton.disabled = false;
  }
}

// Load assessment components for the selected assignment
async function loadAssessmentComponents(assignmentId) {
  try {
    const response = await fetch(
      `/teacher/assignments/${assignmentId}/assessment-components`,
    );

    const components = await response.json();

    if (!response.ok) {
      throw new Error(
        components.message || "Failed to load assessment components.",
      );
    }

    console.log("Assessment components:", components);

    return components;
  } catch (error) {
    console.error("Error loading assessment components:", error);
    return [];
  }
}
// Teacher Logout
document
  .getElementById("teacherLogoutBtn")
  .addEventListener("click", async function () {
    const response = await fetch("/teacher/logout", {
      method: "POST",
    });

    if (response.ok) {
      window.location.href = "teacher-login.html";
    } else {
      alert("Unable to log out. Please try again.");
    }
  });

// Load dashboard when page opens
loadTeacherDashboard();
// =====================================
// TEACHER DASHBOARD SIDEBAR TOGGLE
// =====================================

const sidebarToggle = document.getElementById("sidebarToggle");
const teacherSidebar = document.getElementById("teacherSidebar");

sidebarToggle.addEventListener("click", function () {
  teacherSidebar.classList.toggle("sidebar-open");
});

// Close sidebar after selecting a menu item on mobile
const sidebarLinks = document.querySelectorAll(".sidebar-link");

sidebarLinks.forEach(function (link) {
  link.addEventListener("click", function () {
    if (window.innerWidth <= 768) {
      teacherSidebar.classList.remove("sidebar-open");
    }
  });
});
// Connect Save Marks button
document.getElementById("saveMarksBtn").addEventListener("click", () => {
  saveTeacherMarks();
});
