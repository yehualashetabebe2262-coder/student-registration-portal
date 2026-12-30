console.log("JavaScript file loaded successfully!");

let studentCropper = null;
let croppedStudentPhoto = null;
// Ethiopian phone number validation
function normalizeEthiopianPhone(phone) {
  const number = phone.replace(/[\s-]/g, "");

  // Accept local format: 09XXXXXXXX or 07XXXXXXXX
  // Accept international format: +2519XXXXXXXX or +2517XXXXXXXX
  const validLocal = /^0[79]\d{8}$/;
  const validInternational = /^\+251[79]\d{8}$/;

  if (validLocal.test(number)) {
    return "+251" + number.substring(1);
  }

  if (validInternational.test(number)) {
    return number;
  }

  return null;
}

// =====================================
// LOAD GRADES
// =====================================

async function loadGrades() {
  const gradeSelect = document.getElementById("grade_id");

  if (!gradeSelect) return;

  try {
    const response = await fetch("/grades");

    if (!response.ok) {
      throw new Error("Failed to load grades");
    }

    const grades = await response.json();

    gradeSelect.innerHTML = '<option value="">Select Grade</option>';

    grades.forEach((grade) => {
      const option = document.createElement("option");

      option.value = grade.id;
      option.textContent = `Grade ${grade.grade_number}`;

      gradeSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Grade loading error:", error);
    showToast("Unable to load grades.", "error");
  }
}

// =====================================
// LOAD SECTIONS WHEN GRADE CHANGES
// =====================================

async function loadSections(gradeId) {
  const sectionSelect = document.getElementById("section_id");

  if (!sectionSelect) return;

  sectionSelect.innerHTML = '<option value="">Select Section</option>';

  if (!gradeId) return;

  try {
    const response = await fetch("/sections");

    if (!response.ok) {
      throw new Error("Failed to load sections");
    }

    const sections = await response.json();

    const filteredSections = sections.filter(
      (section) => String(section.grade_id) === String(gradeId),
    );

    filteredSections.forEach((section) => {
      const option = document.createElement("option");

      option.value = section.id;
      option.textContent = section.section_name;

      sectionSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Section loading error:", error);
    showToast("Unable to load sections.", "error");
  }
}

// =====================================
// GRADE CHANGE EVENT
// =====================================

document.addEventListener("DOMContentLoaded", () => {
  const gradeSelect = document.getElementById("grade_id");

  if (gradeSelect) {
    gradeSelect.addEventListener("change", function () {
      loadSections(this.value);
    });
  }

  loadGrades();
});

// =====================================
// 1. LOAD HIGH SCHOOL STUDENTS
// =====================================

let allStudents = [];

async function loadStudents() {
  const tbody = document.getElementById("studentTableBody");

  if (!tbody) return;

  try {
    const response = await fetch("/students");

    if (!response.ok) {
      throw new Error("Failed to load students");
    }

    allStudents = await response.json();

    displayStudents(allStudents);
  } catch (error) {
    console.error("Loading error:", error);

    tbody.innerHTML = `
      <tr>
        <td colspan="7">Unable to load student records.</td>
      </tr>
    `;
  }
}

// =====================================
// 2. DISPLAY STUDENTS
// =====================================

function displayStudents(students) {
  const tbody = document.getElementById("studentTableBody");

  if (!tbody) return;

  tbody.innerHTML = "";

  if (students.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7">No students found.</td>
      </tr>
    `;
    return;
  }

  students.forEach((student) => {
    const row = document.createElement("tr");

    const values = [
      student.student_number,
      `${student.first_name} ${student.middle_name || ""} ${student.last_name}`
        .replace(/\s+/g, " ")
        .trim(),
      `Grade ${student.grade_number}`,
      student.section_name || "Not Assigned",
      student.phone,
      student.email,
      student.student_status,
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value ?? "";
      row.appendChild(cell);
    });

    tbody.appendChild(row);
  });
}

// =====================================
// 3. FILTER STUDENTS BY GRADE
// =====================================

const gradeFilter = document.getElementById("gradeFilter");

if (gradeFilter) {
  gradeFilter.addEventListener("change", function () {
    const selectedGrade = this.value;

    const filteredStudents = selectedGrade
      ? allStudents.filter(
          (student) => String(student.grade_number) === selectedGrade,
        )
      : allStudents;

    displayStudents(filteredStudents);
  });
}

// =====================================
// 2. REGISTER HIGH SCHOOL STUDENT
// =====================================

document
  .getElementById("studentForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const msg = document.getElementById("msg");
    const form = document.getElementById("studentForm");
    const photoInput = document.getElementById("studentPhoto");
    const rawPhone = document.getElementById("phone").value.trim();

    if (!rawPhone) {
      showToast("Student phone number is required.", "warning");
      return;
    }

    const normalizedPhone = normalizeEthiopianPhone(rawPhone);

    if (!normalizedPhone) {
      showToast(
        "Please enter a valid Ethiopian mobile number (09XXXXXXXX, 07XXXXXXXX, +2519XXXXXXXX, or +2517XXXXXXXX).",
        "warning",
      );
      return;
    }

    // Require cropping if a photo was selected
    if (photoInput.files.length > 0 && !croppedStudentPhoto) {
      showToast("Please crop the selected student photo first.", "warning");
      return;
    }

    const formData = new FormData();

    formData.append(
      "first_name",
      document.getElementById("first_name").value.trim(),
    );
    formData.append(
      "middle_name",
      document.getElementById("middle_name").value.trim(),
    );
    formData.append(
      "last_name",
      document.getElementById("last_name").value.trim(),
    );

    formData.append("gender", document.getElementById("gender").value);
    formData.append(
      "date_of_birth",
      document.getElementById("date_of_birth").value,
    );

    formData.append("phone", normalizedPhone);
    formData.append("email", document.getElementById("email").value.trim());

    formData.append("grade_id", document.getElementById("grade_id").value);
    formData.append("section_id", document.getElementById("section_id").value);

    formData.append(
      "enrollment_date",
      document.getElementById("enrollment_date").value,
    );
    formData.append("address", document.getElementById("address").value.trim());

    // Attach cropped photo
    if (croppedStudentPhoto) {
      formData.append("photo", croppedStudentPhoto);
    }

    msg.style.color = "blue";
    msg.textContent = "Registering student...";

    try {
      const response = await fetch("/students", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed");
      }

      showToast(
        `${data.message} Student Number: ${data.student_number}`,
        "success",
      );

      msg.textContent = "";

      form.reset();

      // Reset photo preview
      croppedStudentPhoto = null;

      document.getElementById("photoPreview").style.display = "none";
      document.getElementById("photoPlaceholder").style.display = "block";

      // Reset section dropdown
      document.getElementById("section_id").innerHTML =
        '<option value="">Select Section</option>';

      await loadStudents();
    } catch (error) {
      console.error("Registration error:", error);

      showToast(error.message || "Server connection error.", "error");

      msg.textContent = "";
    }
  });

// =====================================
// 3. STUDENT PHOTO PREVIEW AND CROPPING
// =====================================

document.addEventListener("DOMContentLoaded", () => {
  const photoInput = document.getElementById("studentPhoto");
  const cropImage = document.getElementById("cropImage");
  const cropControls = document.getElementById("cropControls");

  const cropPhotoBtn = document.getElementById("cropPhotoBtn");
  const cancelCropBtn = document.getElementById("cancelCropBtn");

  const photoPreview = document.getElementById("photoPreview");
  const photoPlaceholder = document.getElementById("photoPlaceholder");

  if (!photoInput) return;

  // Select photo
  photoInput.addEventListener("change", function (event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image.");
      photoInput.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Please select an image smaller than 5 MB.");
      photoInput.value = "";
      return;
    }

    croppedStudentPhoto = null;

    const imageURL = URL.createObjectURL(file);

    cropImage.src = imageURL;
    cropControls.style.display = "block";

    cropImage.onload = function () {
      if (studentCropper) {
        studentCropper.destroy();
      }

      studentCropper = new Cropper(cropImage, {
        aspectRatio: 1,
        viewMode: 1,
        dragMode: "move",
        autoCropArea: 0.8,
        responsive: true,
      });
    };
  });

  // Crop photo
  cropPhotoBtn.addEventListener("click", function () {
    if (!studentCropper) return;

    const canvas = studentCropper.getCroppedCanvas({
      width: 400,
      height: 400,
    });

    canvas.toBlob(
      function (blob) {
        if (!blob) {
          alert("Unable to crop this photo.");
          return;
        }

        croppedStudentPhoto = new File([blob], "student-photo.jpg", {
          type: "image/jpeg",
        });

        photoPreview.src = URL.createObjectURL(blob);

        photoPreview.style.display = "block";
        photoPlaceholder.style.display = "none";

        cropControls.style.display = "none";

        studentCropper.destroy();
        studentCropper = null;
      },
      "image/jpeg",
      0.9,
    );
  });

  // Cancel cropping
  cancelCropBtn.addEventListener("click", function () {
    if (studentCropper) {
      studentCropper.destroy();
      studentCropper = null;
    }

    croppedStudentPhoto = null;
    cropControls.style.display = "none";
    photoInput.value = "";
  });
});

// =====================================
// 4. LOAD STUDENTS WHEN PAGE OPENS
// =====================================

window.addEventListener("DOMContentLoaded", loadStudents);
// =====================================
// TOAST NOTIFICATION FUNCTION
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
