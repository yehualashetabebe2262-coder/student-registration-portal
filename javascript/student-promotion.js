const academicYearSelect = document.getElementById("academicYearSelect");
const loadStudentsButton = document.getElementById("loadStudentsButton");
const processPromotionButton = document.getElementById(
  "processPromotionButton",
);
const promotionTableBody = document.getElementById("promotionTableBody");
const promotionMessage = document.getElementById("promotionMessage");

let annualResults = [];

function showPromotionMessage(message, type = "success") {
  promotionMessage.textContent = message;
  promotionMessage.className =
    type === "error" ? "message-error" : "message-success";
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
  } catch (error) {
    showPromotionMessage(error.message, "error");
  }
}

document.addEventListener("DOMContentLoaded", loadAcademicYears);
async function loadAnnualResults() {
  const yearId = academicYearSelect.value;
  const gradeNumber = document.getElementById("gradeNumber").value;

  if (!yearId) {
    showPromotionMessage("Please select an academic year.", "error");
    return;
  }

  if (!gradeNumber) {
    showPromotionMessage("Please select a grade.", "error");
    return;
  }

  loadStudentsButton.disabled = true;
  processPromotionButton.disabled = true;

  showPromotionMessage("Loading annual results...");

  promotionTableBody.innerHTML = `
    <tr>
      <td colspan="8">Loading annual results...</td>
    </tr>
  `;

  try {
    const response = await fetch(`/admin/rankings/annual/${yearId}`);
    const results = await response.json();

    if (!response.ok) {
      throw new Error(results.message || "Failed to load annual results.");
    }

    annualResults = results;
    annualResults = results.filter(
      (student) => Number(student.grade_number) === Number(gradeNumber),
    );
    renderPromotionResults();

    showPromotionMessage(
      `${annualResults.length} Grade ${gradeNumber} student records loaded.`,
    );
  } catch (error) {
    annualResults = [];

    promotionTableBody.innerHTML = `
      <tr>
        <td colspan="8">Unable to load annual results.</td>
      </tr>
    `;

    showPromotionMessage(error.message, "error");
  } finally {
    loadStudentsButton.disabled = false;
  }
}

loadStudentsButton.addEventListener("click", loadAnnualResults);
function renderPromotionResults() {
  promotionTableBody.innerHTML = "";

  if (!Array.isArray(annualResults) || annualResults.length === 0) {
    promotionTableBody.innerHTML = `
      <tr>
        <td colspan="8">No students found for this academic year.</td>
      </tr>
    `;

    processPromotionButton.disabled = true;
    return;
  }

  annualResults.forEach((student, index) => {
    const fullName = [
      student.first_name,
      student.middle_name,
      student.last_name,
    ]
      .filter(Boolean)
      .join(" ");

    const complete = student.result_status === "Complete";
    const average = student.annual_average;

    let decision = "Pending";

    if (complete && Number.isFinite(Number(average))) {
      if (Number(student.grade_number) === 12) {
        decision = "Completed";
      } else if (Number(average) >= 50) {
        decision = "Promote";
      } else {
        decision = "Repeat";
      }
    }

    const row = document.createElement("tr");

    const decisionCell = complete
      ? `
        <select class="promotion-decision" data-index="${index}">
          <option value="${decision}">${decision}</option>
        </select>
      `
      : "Pending — Incomplete results";

    row.innerHTML = `
      <td>${escapePromotionHTML(student.student_number)}</td>
      <td>${escapePromotionHTML(fullName)}</td>
      <td>${escapePromotionHTML(student.grade_number)}</td>
      <td>${escapePromotionHTML(student.section_name)}</td>
      <td>${average ?? "Pending"}</td>
      <td>${student.rank ?? "—"}</td>
      <td>${escapePromotionHTML(student.recommendation ?? "Pending")}</td>
      <td>${decisionCell}</td>
    `;

    promotionTableBody.appendChild(row);
  });

  const hasCompleteResults = annualResults.some(
    (student) =>
      student.result_status === "Complete" &&
      student.annual_average !== null &&
      student.annual_average !== undefined,
  );

  processPromotionButton.disabled = !hasCompleteResults;
}

function escapePromotionHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}
// =====================================
// PROCESS PROMOTION CALCULATION
// =====================================

processPromotionButton.addEventListener("click", async () => {
  const sourceYearId = academicYearSelect.value;
  const gradeNumber = document.getElementById("gradeNumber").value;

  if (!sourceYearId || !gradeNumber) {
    showPromotionMessage("Please select an academic year and grade.", "error");
    return;
  }

  processPromotionButton.disabled = true;

  try {
    const response = await fetch("/admin/promotion/process", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sourceYearId,
        nextYearId: 30001,
        gradeNumber,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Promotion calculation failed.");
    }

    showPromotionMessage(result.message);
  } catch (error) {
    showPromotionMessage(error.message, "error");
  } finally {
    processPromotionButton.disabled = false;
  }
});
