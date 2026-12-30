async function loadStudentDashboard() {
  const studentProfile = document.getElementById("studentProfile");
  const academicInformation = document.getElementById("academicInformation");
  const academicHistory = document.getElementById("academicHistory");
  const studentSubjects = document.getElementById("studentSubjects");
  const studentResults = document.getElementById("studentResults");

  try {
    const response = await fetch("/student/dashboard-data");
    const result = await response.json();

    if (!response.ok) {
      studentProfile.innerHTML = `
        <p style="color: red;">${result.message}</p>
      `;
      return;
    }

    // Display student personal information
    const student = result.student;

    const fullName = [
      student.first_name,
      student.middle_name,
      student.last_name,
    ]
      .filter(Boolean)
      .join(" ");

    studentProfile.innerHTML = `
      <p><strong>Name:</strong> ${fullName}</p>
      <p><strong>Student Number:</strong> ${student.student_number}</p>
      <p><strong>Gender:</strong> ${student.gender}</p>
      <p><strong>Email:</strong> ${student.email || "Not provided"}</p>
      <p><strong>Phone:</strong> ${student.phone || "Not provided"}</p>
      <p><strong>Address:</strong> ${student.address || "Not provided"}</p>
    `;

    // Display current academic information
    academicInformation.innerHTML = `
      <p><strong>Grade:</strong> ${student.grade_number}</p>
      <p><strong>Section:</strong> ${student.section_name || "Not Assigned"}</p>
      <p><strong>Enrollment Date:</strong> ${
        student.enrollment_date
          ? new Date(student.enrollment_date).toLocaleDateString("en-GB", {
              timeZone: "Africa/Addis_Ababa",
            })
          : "Not provided"
      }</p>
      <p><strong>Status:</strong> ${student.student_status}</p>
    `;

    // Display student's enrolled subjects
    if (!result.subjects || result.subjects.length === 0) {
      studentSubjects.innerHTML = `
        <p>No subjects assigned to your grade yet.</p>
      `;
    } else {
      studentSubjects.innerHTML = "";

      result.subjects.forEach((subject) => {
        const item = document.createElement("p");
        item.textContent = `${subject.subject_code} - ${subject.subject_name}`;
        studentSubjects.appendChild(item);
      });
    }

    // Display academic history
    if (!result.academicHistory || result.academicHistory.length === 0) {
      academicHistory.innerHTML = `
        <p>No academic history available yet.</p>
      `;
    } else {
      academicHistory.innerHTML = "";

      result.academicHistory.forEach((record) => {
        const item = document.createElement("p");

        item.textContent =
          `${record.year_name} - Grade ${record.grade_number} - ` +
          `Section ${record.section_name || "Not Assigned"} - ` +
          `${record.enrollment_status}`;

        academicHistory.appendChild(item);
      });
    }

    // Retrieve student's academic results
    const resultsResponse = await fetch("/student/results");
    const academicResults = await resultsResponse.json();

    if (!resultsResponse.ok) {
      throw new Error(
        academicResults.message || "Unable to load academic results.",
      );
    }

    console.log("Student academic results:", academicResults);

    // Retrieve private academic summary and ranking
    const summaryResponse = await fetch("/student/results-summary");
    const academicSummaries = await summaryResponse.json();

    if (!summaryResponse.ok) {
      throw new Error(
        academicSummaries.message || "Unable to load academic summary.",
      );
    }

    // Display academic results
    if (!Array.isArray(academicResults) || academicResults.length === 0) {
      studentResults.innerHTML = `
    <p>No academic results available yet.</p>
  `;
    } else {
      studentResults.innerHTML = "";

      const groupedResults = {};

      // Group marks by academic year and subject
      academicResults.forEach((record) => {
        const key = `${record.year_name}-${record.subject_code}`;

        if (!groupedResults[key]) {
          groupedResults[key] = {
            year: record.year_name,
            subjectCode: record.subject_code,
            subjectName: record.subject_name,
            firstSemester: null,
            secondSemester: null,
          };
        }

        const total = Number(record.marks_obtained);

        if (record.semester_name === "First Semester") {
          groupedResults[key].firstSemester =
            (groupedResults[key].firstSemester || 0) + total;
        }

        if (record.semester_name === "Second Semester") {
          groupedResults[key].secondSemester =
            (groupedResults[key].secondSemester || 0) + total;
        }
      });

      // Group subjects by academic year
      const yearGroups = {};

      Object.values(groupedResults).forEach((subject) => {
        if (!yearGroups[subject.year]) {
          yearGroups[subject.year] = [];
        }

        yearGroups[subject.year].push(subject);
      });

      // Display each academic year
      Object.entries(yearGroups).forEach(([year, subjects]) => {
        const summary = academicSummaries.find(
          (item) => item.year_name === year,
        );

        const resultCard = document.createElement("div");
        resultCard.className = "student-result-card";

        let tableHTML = `
      <h3>Academic Year: ${year}</h3>

      <div class="table-responsive">
        <table>
          <thead>
            <tr>
              <th>Subject</th>
              <th>First Semester</th>
              <th>Second Semester</th>
              <th>Annual Average</th>
            </tr>
          </thead>
          <tbody>
    `;

        subjects.forEach((subject) => {
          const first = subject.firstSemester;
          const second = subject.secondSemester;

          const annualAverage =
            first !== null && second !== null
              ? ((first + second) / 2).toFixed(2)
              : "Pending";

          tableHTML += `
        <tr>
          <td>
            <strong>${subject.subjectCode}</strong><br>
            ${subject.subjectName}
          </td>
          <td>${first !== null ? first.toFixed(2) + " / 100" : "Pending"}</td>
          <td>${second !== null ? second.toFixed(2) + " / 100" : "Pending"}</td>
          <td><strong>${annualAverage}</strong></td>
        </tr>
      `;
        });

        tableHTML += `
          </tbody>
        </table>
      </div>
    `;

        resultCard.innerHTML = tableHTML;
        studentResults.appendChild(resultCard);
      });
    }

    // Display private academic performance summary
    if (Array.isArray(academicSummaries)) {
      academicSummaries.forEach((summary) => {
        const summaryCard = document.createElement("div");
        summaryCard.className = "student-result-card";

        let summaryHTML = `
      <h3>Academic Performance Summary — ${summary.year_name}</h3>
    `;

        if (summary.status !== "Pending" && summary.rank !== null) {
          summaryHTML += `
        <div class="table-responsive">
          <table>
            <tbody>
              <tr>
                <th>First Semester Total</th>
                <td>${summary.first_semester_total} / ${summary.total_subjects * 100}</td>
              </tr>
              <tr>
                <th>Second Semester Total</th>
                <td>${summary.second_semester_total} / ${summary.total_subjects * 100}</td>
              </tr>
              <tr>
                <th>Annual Average</th>
                <td><strong>${summary.annual_average.toFixed(2)} / 100</strong></td>
              </tr>
              <tr>
                <th>Class Rank</th>
                <td><strong>${summary.rank} out of ${summary.class_size} students</strong></td>
              </tr>
              <tr>
                <th>Grade and Section</th>
                <td>Grade ${summary.grade_number}, Section ${summary.section_name}</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
        } else {
          summaryHTML += `
        <p><strong>Academic ranking:</strong> Pending complete marks.</p>
      `;
        }

        summaryCard.innerHTML = summaryHTML;
        studentResults.appendChild(summaryCard);
      });
    }
  } catch (error) {
    console.error("Student dashboard error:", error);

    studentProfile.innerHTML = `
      <p style="color: red;">Unable to connect to the server.</p>
    `;
  }
}

// Student Logout
document
  .getElementById("studentLogoutBtn")
  .addEventListener("click", async function () {
    try {
      const response = await fetch("/student/logout", {
        method: "POST",
      });

      if (response.ok) {
        window.location.href = "student-login.html";
      } else {
        alert("Unable to log out. Please try again.");
      }
    } catch (error) {
      console.error("Student logout error:", error);
      alert("Unable to connect to the server.");
    }
  });

// Load dashboard when page opens
loadStudentDashboard();
// =====================================
// STUDENT DASHBOARD SIDEBAR TOGGLE
// =====================================

const sidebarToggle = document.getElementById("sidebarToggle");
const studentSidebar = document.getElementById("studentSidebar");

sidebarToggle.addEventListener("click", function () {
  studentSidebar.classList.toggle("sidebar-open");
});

// Close sidebar after selecting a menu item on mobile
const sidebarLinks = document.querySelectorAll(".sidebar-link");

sidebarLinks.forEach(function (link) {
  link.addEventListener("click", function () {
    if (window.innerWidth <= 768) {
      studentSidebar.classList.remove("sidebar-open");
    }
  });
});
