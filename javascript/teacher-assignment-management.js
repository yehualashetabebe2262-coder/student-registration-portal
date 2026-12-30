// Teacher Assignment Management

// Load registered teachers into the dropdown
async function loadTeachers() {
  const teacherSelect = document.getElementById("teacherSelect");
  const message = document.getElementById("assignmentMessage");

  try {
    const response = await fetch("/teachers");

    const teachers = await response.json();

    if (!response.ok) {
      throw new Error(teachers.message || "Unable to load teachers.");
    }

    teacherSelect.innerHTML = `
            <option value="">Select Teacher</option>
        `;

    teachers.forEach((teacher) => {
      const option = document.createElement("option");

      option.value = teacher.teacher_id;

      option.textContent = `${teacher.first_name} ${teacher.last_name} (${teacher.employee_number})`;

      teacherSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Loading teachers error:", error);

    message.textContent = error.message;
    message.style.color = "red";
  }
}

// Load teachers when the page opens
loadTeachers();

// Load academic years into the dropdown
async function loadAcademicYears() {
  const academicYearSelect = document.getElementById("academicYearSelect");

  const message = document.getElementById("assignmentMessage");

  try {
    const response = await fetch("/academic-years");

    const years = await response.json();

    if (!response.ok) {
      throw new Error(years.message || "Unable to load academic years.");
    }

    academicYearSelect.innerHTML = `
            <option value="">Select Academic Year</option>
        `;

    years.forEach((year) => {
      const option = document.createElement("option");

      option.value = year.id;
      option.textContent = year.year_name;

      academicYearSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Academic year loading error:", error);

    message.textContent = error.message;
    message.style.color = "red";
  }
}

// Load academic years when the page opens
loadAcademicYears();

// Load semesters when an academic year is selected
async function loadSemesters(yearId) {
  const semesterSelect = document.getElementById("semesterSelect");

  semesterSelect.innerHTML = `
        <option value="">Select Semester</option>
    `;

  if (!yearId) {
    return;
  }

  try {
    const response = await fetch(`/academic-years/${yearId}/semesters`);

    const semesters = await response.json();

    if (!response.ok) {
      throw new Error(semesters.message || "Unable to load semesters.");
    }

    semesters.forEach((semester) => {
      const option = document.createElement("option");

      option.value = semester.id;
      option.textContent = semester.semester_name;

      semesterSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Semester loading error:", error);

    document.getElementById("assignmentMessage").textContent = error.message;
  }
}

// Listen for academic year selection
document
  .getElementById("academicYearSelect")
  .addEventListener("change", function () {
    loadSemesters(this.value);
  });
// Load grades into the dropdown
async function loadGrades() {
  const gradeSelect = document.getElementById("gradeSelect");

  try {
    const response = await fetch("/grades");

    const grades = await response.json();

    if (!response.ok) {
      throw new Error(grades.message || "Unable to load grades.");
    }

    gradeSelect.innerHTML = `
            <option value="">Select Grade</option>
        `;

    grades.forEach((grade) => {
      const option = document.createElement("option");

      option.value = grade.id;

      option.textContent = `Grade ${grade.grade_number}`;

      gradeSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Grade loading error:", error);

    document.getElementById("assignmentMessage").textContent = error.message;
  }
}

// Load grades when the page opens
loadGrades();
// Load sections based on the selected grade
async function loadSections(gradeId) {
  const sectionSelect = document.getElementById("sectionSelect");

  sectionSelect.innerHTML = `
        <option value="">Select Section</option>
    `;

  if (!gradeId) {
    return;
  }

  try {
    const response = await fetch(`/grades/${gradeId}/sections`);

    const sections = await response.json();

    if (!response.ok) {
      throw new Error(sections.message || "Unable to load sections.");
    }

    sections.forEach((section) => {
      const option = document.createElement("option");

      option.value = section.id;
      option.textContent = section.section_name;

      sectionSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Section loading error:", error);

    document.getElementById("assignmentMessage").textContent = error.message;
  }
}

// Listen for grade selection
document.getElementById("gradeSelect").addEventListener("change", function () {
  loadSections(this.value);
});

// Load subjects based on the selected grade
async function loadSubjects(gradeId) {
  const subjectSelect = document.getElementById("subjectSelect");

  subjectSelect.innerHTML = `
        <option value="">Select Subject</option>
    `;

  if (!gradeId) {
    return;
  }

  try {
    const response = await fetch(`/grades/${gradeId}/subjects`);

    const subjects = await response.json();

    if (!response.ok) {
      throw new Error(subjects.message || "Unable to load subjects.");
    }

    subjects.forEach((subject) => {
      const option = document.createElement("option");

      option.value = subject.id;

      option.textContent = `${subject.subject_name} (${subject.subject_code})`;

      subjectSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Subject loading error:", error);

    document.getElementById("assignmentMessage").textContent = error.message;
  }
}

// Listen for grade selection
document.getElementById("gradeSelect").addEventListener("change", function () {
  loadSubjects(this.value);
});

// Handle Teacher Assignment Form
document
  .getElementById("teacherAssignmentForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const message = document.getElementById("assignmentMessage");

    const teacher_id = document.getElementById("teacherSelect").value;

    const grade_subject_id = document.getElementById("subjectSelect").value;

    const section_id = document.getElementById("sectionSelect").value;

    const semester_id = document.getElementById("semesterSelect").value;

    message.textContent = "Assigning teacher...";
    message.style.color = "blue";

    try {
      const response = await fetch("/teacher-assignments", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          teacher_id,
          grade_subject_id,
          section_id,
          semester_id,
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
      loadTeacherAssignments();

      document.getElementById("teacherAssignmentForm").reset();

      // Clear dependent dropdowns
      document.getElementById("semesterSelect").innerHTML =
        '<option value="">Select Semester</option>';

      document.getElementById("sectionSelect").innerHTML =
        '<option value="">Select Section</option>';

      document.getElementById("subjectSelect").innerHTML =
        '<option value="">Select Subject</option>';
    } catch (error) {
      console.error("Teacher assignment error:", error);

      message.textContent = "Unable to connect to the server.";

      message.style.color = "red";
    }
  });
// Load and display all teacher assignments
async function loadTeacherAssignments() {
  const container = document.getElementById("teacherAssignments");

  try {
    const response = await fetch("/teacher-assignments");

    const assignments = await response.json();

    if (!response.ok) {
      throw new Error(assignments.message || "Unable to load assignments.");
    }

    if (assignments.length === 0) {
      container.innerHTML = `
                <p>No teacher assignments have been created yet.</p>
            `;

      return;
    }

    let tableHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Teacher</th>
                        <th>Employee Number</th>
                        <th>Grade</th>
                        <th>Section</th>
                        <th>Subject</th>
                        <th>Academic Year</th>
                        <th>Semester</th>
                    </tr>
                </thead>

                <tbody>
        `;

    assignments.forEach((assignment) => {
      tableHTML += `
                <tr>
                    <td>${assignment.first_name} ${assignment.last_name}</td>
                    <td>${assignment.employee_number}</td>
                    <td>Grade ${assignment.grade_number}</td>
                    <td>${assignment.section_name}</td>
                    <td>${assignment.subject_name}</td>
                    <td>${assignment.year_name}</td>
                    <td>${assignment.semester_name}</td>
                </tr>
            `;
    });

    tableHTML += `
                </tbody>
            </table>
        `;

    container.innerHTML = tableHTML;
  } catch (error) {
    console.error("Assignment loading error:", error);

    container.innerHTML = `
            <p style="color: red;">${error.message}</p>
        `;
  }
}

// Load assignments when the page opens
loadTeacherAssignments();
