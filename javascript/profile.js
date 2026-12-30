document.addEventListener("DOMContentLoaded", loadStudentProfile);

// =====================================
// LOAD STUDENT PROFILE
// =====================================
async function loadStudentProfile() {
  const params = new URLSearchParams(window.location.search);
  const studentId = params.get("id");

  if (!studentId) {
    showToast("No student ID was provided.", "error");

    setTimeout(() => {
      window.location.href = "dashboard.html";
    }, 1500);

    return;
  }

  try {
    const response = await fetch("/students");

    if (!response.ok) {
      throw new Error("Unable to load student records.");
    }

    const students = await response.json();

    // Find student using the correct database ID
    const student = students.find(
      (item) => String(item.id) === String(studentId),
    );

    if (!student) {
      showToast("Student record not found.", "error");

      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 1500);

      return;
    }

    displayStudentProfile(student);
  } catch (error) {
    console.error("Profile loading error:", error);
    showToast("Unable to load student profile.", "error");
  }
}

// =====================================
// DISPLAY STUDENT PROFILE
// =====================================
function displayStudentProfile(student) {
  const fullName =
    [student.first_name, student.middle_name, student.last_name]
      .filter(Boolean)
      .join(" ") || "Name unavailable";

  // Display text safely
  function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
      element.textContent =
        value !== null && value !== undefined && value !== ""
          ? value
          : "Not available";
    }
  }

  // Student information
  setText("studentName", fullName);
  setText("studentNumber", student.student_number);
  setText("firstName", student.first_name);
  setText("middleName", student.middle_name);
  setText("lastName", student.last_name);
  setText("gender", student.gender);
  setText("dateOfBirth", formatDate(student.date_of_birth));
  setText("phone", student.phone);
  setText("email", student.email);
  setText("address", student.address);

  // Academic information
  setText(
    "grade",
    student.grade_number ? `Grade ${student.grade_number}` : "Not assigned",
  );

  setText("section", student.section_name);
  setText("enrollmentDate", formatDate(student.enrollment_date));
  setText("studentStatus", student.student_status);

  // Generate student initials
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name.charAt(0).toUpperCase())
    .join("");

  setText("studentInitials", initials || "ST");

  // Display student photo
  const studentPhoto = document.getElementById("studentPhotoDisplay");

  const studentInitials = document.getElementById("studentInitials");

  if (student.photo) {
    studentPhoto.src = `/${student.photo}`;
    studentPhoto.style.display = "block";
    studentInitials.style.display = "none";

    studentPhoto.onerror = function () {
      studentPhoto.style.display = "none";
      studentInitials.style.display = "flex";
    };
  } else {
    studentPhoto.style.display = "none";
    studentInitials.style.display = "flex";
  }

  // Edit Student button
  const editStudentBtn = document.getElementById("editStudentBtn");

  if (editStudentBtn) {
    editStudentBtn.addEventListener("click", () => {
      window.location.href = `edit-student.html?id=${encodeURIComponent(student.id)}`;
    });
  }
}

// =====================================
// FORMAT DATES
// =====================================
function formatDate(dateValue) {
  if (!dateValue) {
    return "Not available";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-GB", {
    timeZone: "Africa/Addis_Ababa",
  });
}

// =====================================
// TOAST NOTIFICATIONS
// =====================================
function showToast(message, type = "success") {
  const toastContainer = document.getElementById("toastContainer");

  if (!toastContainer) return;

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
