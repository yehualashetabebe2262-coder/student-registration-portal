// Assessment Management

// Load academic years
async function loadAcademicYears() {
  const academicYearSelect = document.getElementById("academicYearSelect");
  const message = document.getElementById("assessmentMessage");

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

// Load semesters based on the selected academic year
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

    document.getElementById("assessmentMessage").textContent = error.message;
  }
}

// Listen for academic year selection
document
  .getElementById("academicYearSelect")
  .addEventListener("change", function () {
    loadSemesters(this.value);
  });
// Load grades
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

    document.getElementById("assessmentMessage").textContent = error.message;
  }
}

// Load grades when the page opens
loadGrades();
// Load subjects based on selected grade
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

    document.getElementById("assessmentMessage").textContent = error.message;
  }
}

// Listen for grade selection
document.getElementById("gradeSelect").addEventListener("change", function () {
  loadSubjects(this.value);
});
// Load saved assessments when subject changes
document
  .getElementById("subjectSelect")
  .addEventListener("change", function () {
    loadAssessmentComponents();
  });

// Load saved assessments when semester changes
document
  .getElementById("semesterSelect")
  .addEventListener("change", function () {
    loadAssessmentComponents();
  });
// Load saved assessment components
async function loadAssessmentComponents() {
  const gradeSubjectId = document.getElementById("subjectSelect").value;
  const semesterId = document.getElementById("semesterSelect").value;

  const caInput = document.getElementById("caWeight");
  const midtermInput = document.getElementById("midtermWeight");
  const finalInput = document.getElementById("finalWeight");
  const message = document.getElementById("assessmentMessage");

  // Clear fields before loading
  caInput.value = "";
  midtermInput.value = "";
  finalInput.value = "";
  calculateTotalWeight();

  if (!gradeSubjectId || !semesterId) {
    return;
  }

  try {
    const response = await fetch(
      `/assessment-components?grade_subject_id=${gradeSubjectId}&semester_id=${semesterId}`,
    );

    const components = await response.json();

    if (!response.ok) {
      throw new Error(
        components.message || "Unable to load assessment components.",
      );
    }

    components.forEach((component) => {
      if (component.component_name === "Continuous Assessment") {
        caInput.value = component.weight_percentage;
      }

      if (component.component_name === "Midterm Examination") {
        midtermInput.value = component.weight_percentage;
      }

      if (component.component_name === "Final Examination") {
        finalInput.value = component.weight_percentage;
      }
    });

    calculateTotalWeight();
  } catch (error) {
    console.error("Assessment loading error:", error);
    message.textContent = error.message;
    message.style.color = "red";
  }
}
// Calculate total assessment weight
function calculateTotalWeight() {
  const caWeight = Number(document.getElementById("caWeight").value) || 0;

  const midtermWeight =
    Number(document.getElementById("midtermWeight").value) || 0;

  const finalWeight = Number(document.getElementById("finalWeight").value) || 0;

  const total = caWeight + midtermWeight + finalWeight;

  const totalWeight = document.getElementById("totalWeight");

  totalWeight.textContent = `Total Weight: ${total.toFixed(2)}%`;

  if (total === 100) {
    totalWeight.style.color = "green";
  } else {
    totalWeight.style.color = "red";
  }
}

// Listen for changes in assessment percentages
document
  .getElementById("caWeight")
  .addEventListener("input", calculateTotalWeight);

document
  .getElementById("midtermWeight")
  .addEventListener("input", calculateTotalWeight);

document
  .getElementById("finalWeight")
  .addEventListener("input", calculateTotalWeight);
// Save assessment configuration
document
  .getElementById("assessmentForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const message = document.getElementById("assessmentMessage");

    const grade_subject_id = document.getElementById("subjectSelect").value;

    const semester_id = document.getElementById("semesterSelect").value;

    const caWeight = Number(document.getElementById("caWeight").value);

    const midtermWeight = Number(
      document.getElementById("midtermWeight").value,
    );

    const finalWeight = Number(document.getElementById("finalWeight").value);

    const total = caWeight + midtermWeight + finalWeight;

    // Validate total percentage
    if (Math.abs(total - 100) > 0.001) {
      message.textContent = "Total assessment weight must equal 100%.";

      message.style.color = "red";

      return;
    }

    message.textContent = "Saving assessment configuration...";

    message.style.color = "blue";

    try {
      const response = await fetch("/assessment-components", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          grade_subject_id,
          semester_id,
          caWeight,
          midtermWeight,
          finalWeight,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to save assessment configuration.",
        );
      }

      message.textContent = result.message;

      message.style.color = "green";
    } catch (error) {
      console.error("Assessment saving error:", error);

      message.textContent = error.message;

      message.style.color = "red";
    }
  });
