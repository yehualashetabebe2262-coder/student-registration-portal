// Get HTML elements
const gradeSelect = document.getElementById("gradeSelect");
const sectionForm = document.getElementById("sectionForm");
const sectionName = document.getElementById("sectionName");
const sectionsContainer = document.getElementById("sectionsContainer");

// Load Grades 9–12
async function loadGrades() {
  try {
    const response = await fetch("/grades");

    if (!response.ok) {
      throw new Error("Failed to load grades.");
    }

    const grades = await response.json();

    grades.forEach((grade) => {
      const option = document.createElement("option");

      option.value = grade.id;
      option.textContent = `Grade ${grade.grade_number}`;

      gradeSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Error loading grades:", error);
    alert("Unable to load grades.");
  }
}

// Load sections for the selected grade
async function loadSections(gradeId) {
  sectionsContainer.textContent = "Loading sections...";

  try {
    const response = await fetch(`/grades/${gradeId}/sections`);

    if (!response.ok) {
      throw new Error("Failed to load sections.");
    }

    const sections = await response.json();

    sectionsContainer.innerHTML = "";

    if (sections.length === 0) {
      sectionsContainer.textContent =
        "No sections have been created for this grade.";
      return;
    }

    sections.forEach((section) => {
      const item = document.createElement("div");

      const name = document.createElement("span");
      name.textContent = `Section ${section.section_name}`;

      // Edit button
      const editButton = document.createElement("button");
      editButton.textContent = "Edit";

      editButton.addEventListener("click", async () => {
        const newName = prompt(
          "Enter the new section name:",
          section.section_name,
        );

        if (newName === null) return;

        if (!newName.trim()) {
          alert("Section name cannot be empty.");
          return;
        }

        try {
          const updateResponse = await fetch(`/sections/${section.id}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              section_name: newName.trim(),
            }),
          });

          const data = await updateResponse.json();

          if (!updateResponse.ok) {
            alert(data.message);
            return;
          }

          alert(data.message);
          loadSections(gradeId);
        } catch (error) {
          console.error("Error updating section:", error);
          alert("Unable to update section.");
        }
      });

      // Delete button
      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", async () => {
        const confirmed = confirm(
          `Are you sure you want to delete Section ${section.section_name}?`,
        );

        if (!confirmed) return;

        try {
          const deleteResponse = await fetch(`/sections/${section.id}`, {
            method: "DELETE",
          });

          const data = await deleteResponse.json();

          if (!deleteResponse.ok) {
            alert(data.message);
            return;
          }

          alert(data.message);
          loadSections(gradeId);
        } catch (error) {
          console.error("Error deleting section:", error);
          alert("Unable to delete section.");
        }
      });

      item.appendChild(name);
      item.appendChild(editButton);
      item.appendChild(deleteButton);

      sectionsContainer.appendChild(item);
    });
  } catch (error) {
    console.error("Error loading sections:", error);
    sectionsContainer.textContent = "Unable to load sections.";
  }
}

// Load sections when a grade is selected
gradeSelect.addEventListener("change", () => {
  const gradeId = gradeSelect.value;

  if (gradeId) {
    loadSections(gradeId);
  } else {
    sectionsContainer.textContent = "Select a grade to view its sections.";
  }
});

// Create a new section
sectionForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const gradeId = gradeSelect.value;
  const section = sectionName.value.trim();

  if (!gradeId || !section) {
    alert("Please select a grade and enter a section name.");
    return;
  }

  try {
    const response = await fetch("/sections", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        grade_id: gradeId,
        section_name: section,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Failed to create section.");
      return;
    }

    alert(data.message);

    sectionForm.reset();

    // Reload sections for the selected grade
    await loadSections(gradeId);
  } catch (error) {
    console.error("Error creating section:", error);
    alert("Something went wrong while creating the section.");
  }
});

// Initialize the page
loadGrades();
