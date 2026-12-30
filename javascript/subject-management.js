// Load all grades into the grade dropdown
async function loadGrades() {
  try {
    const response = await fetch("/grades");

    if (!response.ok) {
      throw new Error("Failed to load grades.");
    }

    const grades = await response.json();

    const gradeSelect = document.getElementById("gradeSelect");

    gradeSelect.innerHTML = '<option value="">Choose Grade</option>';

    grades.forEach((grade) => {
      const option = document.createElement("option");

      option.value = grade.id;
      option.textContent = `Grade ${grade.grade_number}`;

      gradeSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Error loading grades:", error);
  }
}
// Load all subjects
async function loadSubjects() {
  try {
    const response = await fetch("/subjects");

    if (!response.ok) {
      throw new Error("Failed to load subjects.");
    }

    const subjects = await response.json();

    const subjectsContainer = document.getElementById("subjectsContainer");
    const subjectSelect = document.getElementById("subjectSelect");

    subjectsContainer.innerHTML = "";
    subjectSelect.innerHTML = '<option value="">Choose Subject</option>';

    if (subjects.length === 0) {
      subjectsContainer.innerHTML = "<p>No subjects have been added yet.</p>";
      return;
    }

    subjects.forEach((subject) => {
      // Add subject to dropdown
      const option = document.createElement("option");
      option.value = subject.subject_id;
      option.textContent = `${subject.subject_code} - ${subject.subject_name}`;
      subjectSelect.appendChild(option);

      // Display subject
      const subjectDiv = document.createElement("div");
      subjectDiv.className = "subject-item";

      const subjectInfo = document.createElement("p");
      subjectInfo.textContent = `${subject.subject_code} - ${subject.subject_name}`;

      const description = document.createElement("p");
      description.textContent = subject.description || "No description";

      const editButton = document.createElement("button");
      editButton.textContent = "Edit";
      editButton.type = "button";
      editButton.addEventListener("click", () => editSubject(subject));

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Delete";
      deleteButton.type = "button";
      deleteButton.addEventListener("click", () =>
        deleteSubject(subject.subject_id),
      );

      subjectDiv.appendChild(subjectInfo);
      subjectDiv.appendChild(description);
      subjectDiv.appendChild(editButton);
      subjectDiv.appendChild(deleteButton);

      subjectsContainer.appendChild(subjectDiv);
    });
  } catch (error) {
    console.error("Error loading subjects:", error);
    document.getElementById("subjectsContainer").textContent =
      "Unable to load subjects.";
  }
}

// Create a new subject
document
  .getElementById("subjectForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const subject_code = document.getElementById("subjectCode").value.trim();
    const subject_name = document.getElementById("subjectName").value.trim();
    const description = document
      .getElementById("subjectDescription")
      .value.trim();

    try {
      const response = await fetch("/subjects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject_code,
          subject_name,
          description,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.message || "Failed to create subject.");
        return;
      }

      alert(result.message);

      document.getElementById("subjectForm").reset();

      await loadSubjects();
    } catch (error) {
      console.error("Error creating subject:", error);
      alert("Something went wrong while creating the subject.");
    }
  });
// Edit an existing subject
async function editSubject(subject) {
  const subject_code = prompt("Enter subject code:", subject.subject_code);

  if (subject_code === null) return;

  const subject_name = prompt("Enter subject name:", subject.subject_name);

  if (subject_name === null) return;

  const description = prompt(
    "Enter subject description:",
    subject.description || "",
  );

  if (description === null) return;

  if (!subject_code.trim() || !subject_name.trim()) {
    alert("Subject code and subject name are required.");
    return;
  }

  try {
    const response = await fetch(`/subjects/${subject.subject_id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        subject_code,
        subject_name,
        description,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      alert(result.message || "Failed to update subject.");
      return;
    }

    alert(result.message);

    await loadSubjects();
  } catch (error) {
    console.error("Error updating subject:", error);
    alert("Something went wrong while updating the subject.");
  }
}

// Delete an existing subject
async function deleteSubject(subjectId) {
  const confirmed = confirm("Are you sure you want to delete this subject?");

  if (!confirmed) return;

  try {
    const response = await fetch(`/subjects/${subjectId}`, {
      method: "DELETE",
    });

    const result = await response.json();

    if (!response.ok) {
      alert(result.message || "Failed to delete subject.");
      return;
    }

    alert(result.message);

    await loadSubjects();
  } catch (error) {
    console.error("Error deleting subject:", error);
    alert("Something went wrong while deleting the subject.");
  }
}
// Load subjects assigned to a selected grade
async function loadGradeSubjects(gradeId) {
  const container = document.getElementById("gradeSubjectsContainer");

  if (!gradeId) {
    container.textContent = "Select a grade to view its subjects.";
    return;
  }

  try {
    const response = await fetch(`/grades/${gradeId}/subjects`);

    if (!response.ok) {
      throw new Error("Failed to load grade subjects.");
    }

    const subjects = await response.json();

    container.innerHTML = "";

    if (subjects.length === 0) {
      container.textContent = "No subjects assigned to this grade yet.";
      return;
    }

    subjects.forEach((subject) => {
      const subjectDiv = document.createElement("div");
      subjectDiv.className = "subject-item";

      const subjectInfo = document.createElement("p");
      subjectInfo.textContent = `${subject.subject_code} - ${subject.subject_name}`;

      subjectDiv.appendChild(subjectInfo);
      container.appendChild(subjectDiv);
    });
  } catch (error) {
    console.error("Error loading grade subjects:", error);
    container.textContent = "Unable to load subjects for this grade.";
  }
}
// Load assigned subjects when a grade is selected
document.getElementById("gradeSelect").addEventListener("change", function () {
  const gradeId = this.value;

  loadGradeSubjects(gradeId);
});

// Assign a subject to a grade
document
  .getElementById("assignSubjectForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const grade_id = document.getElementById("gradeSelect").value;
    const subject_id = document.getElementById("subjectSelect").value;

    if (!grade_id || !subject_id) {
      alert("Please select both a grade and a subject.");
      return;
    }

    try {
      const response = await fetch("/grade-subjects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          grade_id,
          subject_id,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.message || "Failed to assign subject.");
        return;
      }

      alert(result.message);

      await loadGradeSubjects(grade_id);

      document.getElementById("subjectSelect").value = "";
    } catch (error) {
      console.error("Error assigning subject:", error);
      alert("Something went wrong while assigning the subject.");
    }
  });

// Initialize Subject Management page
document.addEventListener("DOMContentLoaded", function () {
  loadGrades();
  loadSubjects();
});
