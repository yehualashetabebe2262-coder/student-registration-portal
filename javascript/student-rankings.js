document.addEventListener("DOMContentLoaded", () => {
  const academicYearSelect = document.getElementById("academicYearSelect");
  const rankingTypeSelect = document.getElementById("rankingTypeSelect");
  const semesterSelect = document.getElementById("semesterSelect");
  const semesterFilter = document.getElementById("semesterFilter");
  const loadRankingsButton = document.getElementById("loadRankingsButton");
  const rankingTableBody = document.getElementById("rankingTableBody");
  const rankingMessage = document.getElementById("rankingMessage");
  const rankingDescription = document.getElementById("rankingDescription");

  const firstSemesterHeading = document.getElementById("firstSemesterHeading");
  const secondSemesterHeading = document.getElementById(
    "secondSemesterHeading",
  );
  const annualAverageHeading = document.getElementById("annualAverageHeading");
  const recommendationHeading = document.getElementById(
    "recommendationHeading",
  );

  function escapeHTML(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[character],
    );
  }

  function showMessage(message, type = "info") {
    rankingMessage.textContent = message;
    rankingMessage.style.color = type === "error" ? "#c0392b" : "#1769aa";
  }

  async function loadAcademicYears() {
    try {
      const response = await fetch("/admin/promotion/academic-years");
      const years = await response.json();

      if (!response.ok) {
        throw new Error(years.message || "Failed to load academic years.");
      }

      academicYearSelect.innerHTML =
        '<option value="">Select academic year</option>';

      years.forEach((year) => {
        const option = document.createElement("option");
        option.value = year.id;
        option.textContent = year.year_name;

        if (Number(year.is_current) === 1) {
          option.selected = true;
        }

        academicYearSelect.appendChild(option);
      });

      if (academicYearSelect.value) {
        await loadSemesters();
      }
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function loadSemesters() {
    const yearId = academicYearSelect.value;

    semesterSelect.innerHTML = '<option value="">Loading semesters...</option>';

    if (!yearId) {
      semesterSelect.innerHTML =
        '<option value="">Select academic year first</option>';
      return;
    }

    try {
      const response = await fetch(`/admin/rankings/semesters/${yearId}`);

      const semesters = await response.json();

      if (!response.ok) {
        throw new Error(semesters.message || "Failed to load semesters.");
      }

      semesterSelect.innerHTML = '<option value="">Select semester</option>';

      semesters.forEach((semester) => {
        const option = document.createElement("option");
        option.value = semester.id;
        option.textContent = semester.semester_name;
        semesterSelect.appendChild(option);
      });
    } catch (error) {
      semesterSelect.innerHTML =
        '<option value="">Unable to load semesters</option>';
      showMessage(error.message, "error");
    }
  }

  function updateRankingFilters() {
    const annual = rankingTypeSelect.value === "annual";

    semesterFilter.style.display = annual ? "none" : "block";

    secondSemesterHeading.style.display = annual ? "" : "none";
    annualAverageHeading.style.display = annual ? "" : "none";
    recommendationHeading.style.display = annual ? "" : "none";

    firstSemesterHeading.textContent = annual ? "First Semester" : "Average";
  }

  function renderRankings(rankings) {
    const annual = rankingTypeSelect.value === "annual";
    const columnCount = annual ? 10 : 7;

    rankingTableBody.innerHTML = "";

    if (!Array.isArray(rankings) || rankings.length === 0) {
      rankingTableBody.innerHTML = `
      <tr>
        <td colspan="${columnCount}">
          No students found for this selection.
        </td>
      </tr>
    `;
      return;
    }

    // Group students by grade and section
    const groups = {};

    rankings.forEach((student) => {
      const groupKey = `${student.grade_number}-${student.section_id}`;

      if (!groups[groupKey]) {
        groups[groupKey] = {
          grade: student.grade_number,
          section: student.section_name,
          students: [],
        };
      }

      groups[groupKey].students.push(student);
    });

    // Display each grade and section separately
    Object.values(groups).forEach((group) => {
      const headingRow = document.createElement("tr");

      headingRow.innerHTML = `
      <td colspan="${columnCount}"
          style="
            background: #e8eef6;
            color: #17365d;
            font-weight: bold;
            font-size: 16px;
            padding: 15px;
          ">
        Grade ${escapeHTML(group.grade)}
        — Section ${escapeHTML(group.section)}
      </td>
    `;

      rankingTableBody.appendChild(headingRow);

      group.students.forEach((student) => {
        const fullName = [
          student.first_name,
          student.middle_name,
          student.last_name,
        ]
          .filter(Boolean)
          .join(" ");

        const statusClass =
          student.result_status === "Complete"
            ? "status-complete"
            : "status-pending";

        const row = document.createElement("tr");

        if (annual) {
          row.innerHTML = `
          <td>${student.rank ?? "—"}</td>
          <td>${escapeHTML(student.student_number)}</td>
          <td>${escapeHTML(fullName)}</td>
          <td>${escapeHTML(student.grade_number)}</td>
          <td>${escapeHTML(student.section_name)}</td>
          <td>${student.first_semester_average ?? "—"}</td>
          <td>${student.second_semester_average ?? "—"}</td>
          <td>${student.annual_average ?? "—"}</td>
          <td class="${statusClass}">
            ${escapeHTML(student.result_status)}
          </td>
          <td>${escapeHTML(student.recommendation)}</td>
        `;
        } else {
          row.innerHTML = `
          <td>${student.rank ?? "—"}</td>
          <td>${escapeHTML(student.student_number)}</td>
          <td>${escapeHTML(fullName)}</td>
          <td>${escapeHTML(student.grade_number)}</td>
          <td>${escapeHTML(student.section_name)}</td>
          <td>${student.semester_average ?? "—"}</td>
          <td class="${statusClass}">
            ${escapeHTML(student.result_status)}
          </td>
        `;
        }

        rankingTableBody.appendChild(row);
      });
    });
  }
  async function loadRankings() {
    const yearId = academicYearSelect.value;
    const rankingType = rankingTypeSelect.value;
    const semesterId = semesterSelect.value;

    if (!yearId) {
      showMessage("Please select an academic year.", "error");
      return;
    }

    if (rankingType === "semester" && !semesterId) {
      showMessage("Please select a semester.", "error");
      return;
    }

    const endpoint =
      rankingType === "annual"
        ? `/admin/rankings/annual/${yearId}`
        : `/admin/rankings/semester/${yearId}/${semesterId}`;

    loadRankingsButton.disabled = true;
    showMessage("Loading student rankings...");

    rankingTableBody.innerHTML = `
      <tr>
        <td colspan="${rankingType === "annual" ? 10 : 7}">
          Loading...
        </td>
      </tr>
    `;

    try {
      const response = await fetch(endpoint);
      const rankings = await response.json();

      if (!response.ok) {
        throw new Error(rankings.message || "Failed to load rankings.");
      }

      renderRankings(rankings);

      rankingDescription.textContent =
        rankingType === "annual"
          ? "Annual student rankings by grade and section."
          : "Semester student rankings by grade and section.";

      showMessage(`${rankings.length} student records loaded.`);
    } catch (error) {
      showMessage(error.message, "error");

      rankingTableBody.innerHTML = `
        <tr>
          <td colspan="${rankingType === "annual" ? 10 : 7}">
            Unable to load rankings.
          </td>
        </tr>
      `;
    } finally {
      loadRankingsButton.disabled = false;
    }
  }

  academicYearSelect.addEventListener("change", loadSemesters);
  rankingTypeSelect.addEventListener("change", updateRankingFilters);
  loadRankingsButton.addEventListener("click", loadRankings);

  updateRankingFilters();
  loadAcademicYears();
});
