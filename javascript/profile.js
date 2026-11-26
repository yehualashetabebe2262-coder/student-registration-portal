document.addEventListener("DOMContentLoaded", loadStudentProfile);

async function loadStudentProfile() {
  const params = new URLSearchParams(window.location.search);
  const studentId = params.get("id");

  if (!studentId) {
    alert("No student ID was provided.");
    window.location.href = "dashboard.html";
    return;
  }

  try {
    const response = await fetch("/students");

    if (!response.ok) {
      throw new Error("Unable to load student records.");
    }

    const students = await response.json();

    const student = students.find(
      (item) => String(item.student_id) === studentId,
    );

    if (!student) {
      alert("Student record not found.");
      window.location.href = "dashboard.html";
      return;
    }

    displayStudentProfile(student);
  } catch (error) {
    console.error("Profile loading error:", error);
    alert("Unable to load student profile.");
  }
}

// Display student profile information
function displayStudentProfile(student) {
  const fullName =
    [student.first_name, student.middle_name, student.last_name]
      .filter(Boolean)
      .join(" ") ||
    student.name ||
    "Name unavailable";

  // Function to display text
  function setText(id, value) {
    document.getElementById(id).textContent = value || "Not available";
  }

  // Edit Student button
  document.getElementById("editStudentBtn").addEventListener("click", () => {
    window.location.href = `edit-student.html?id=${encodeURIComponent(student.student_id)}`;
  });

  // Display student information
  setText("studentName", fullName);
  setText("universityId", student.university_id);
  setText("firstName", student.first_name);
  setText("middleName", student.middle_name);
  setText("lastName", student.last_name);
  setText("gender", student.gender);
  setText("dateOfBirth", student.date_of_birth);
  setText("phone", student.phone);
  setText("email", student.email);
  setText("address", student.address);
  setText("department", student.department);
  setText("program", student.program);
  setText("yearLevel", student.year_level);
  setText("semester", student.semester);
  setText("academicYear", student.academic_year);

  // Generate student initials
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name.charAt(0).toUpperCase())
    .join("");

  setText("studentInitials", initials || "ST");

  // Display student profile photo
  const studentPhoto = document.getElementById("studentPhotoDisplay");
  const studentInitials = document.getElementById("studentInitials");

  if (student.photo) {
    studentPhoto.src = `/${student.photo}`;
    studentPhoto.style.display = "block";

    studentInitials.style.display = "none";

    // Show initials if photo cannot load
    studentPhoto.onerror = function () {
      studentPhoto.style.display = "none";
      studentInitials.style.display = "flex";
    };
  } else {
    // Show initials when student has no photo
    studentPhoto.style.display = "none";
    studentInitials.style.display = "flex";
  }
}
