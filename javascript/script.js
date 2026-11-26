console.log("JavaScript file loaded successfully!");

let studentCropper = null;
let croppedStudentPhoto = null;

// =====================================
// 1. LOAD STUDENTS
// =====================================

async function loadStudents() {
  const tbody = document.getElementById("studentTableBody");

  if (!tbody) return;

  try {
    const response = await fetch("/students");

    if (!response.ok) {
      throw new Error("Failed to load students");
    }

    const students = await response.json();

    tbody.innerHTML = "";

    if (students.length === 0) {
      tbody.innerHTML = `
                <tr>
                    <td colspan="7">No students registered yet.</td>
                </tr>
            `;
      return;
    }

    students.forEach((student) => {
      const row = document.createElement("tr");

      const values = [
        student.university_id,
        `${student.first_name} ${student.middle_name || ""} ${student.last_name}`
          .replace(/\s+/g, " ")
          .trim(),
        student.department,
        student.program,
        student.year_level,
        student.phone,
        student.email,
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value ?? "";
        row.appendChild(cell);
      });

      tbody.appendChild(row);
    });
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
// 2. REGISTER STUDENT
// =====================================

document
  .getElementById("studentForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const msg = document.getElementById("msg");
    const form = document.getElementById("studentForm");

    const photoInput = document.getElementById("studentPhoto");

    // Require cropping if a photo was selected
    if (photoInput.files.length > 0 && !croppedStudentPhoto) {
      msg.style.color = "red";
      msg.textContent = "Please crop the selected student photo first.";
      return;
    }

    // Create FormData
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
    formData.append("phone", document.getElementById("phone").value.trim());
    formData.append("email", document.getElementById("email").value.trim());
    formData.append("department", document.getElementById("department").value);
    formData.append("program", document.getElementById("program").value.trim());
    formData.append("year_level", document.getElementById("year_level").value);
    formData.append("semester", document.getElementById("semester").value);
    formData.append(
      "academic_year",
      document.getElementById("academic_year").value.trim(),
    );
    formData.append("address", document.getElementById("address").value.trim());

    // Attach cropped photo if available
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

      msg.style.color = "green";

      msg.textContent = `${data.message} University ID: ${data.university_id}`;

      form.reset();

      // Reset photo preview
      croppedStudentPhoto = null;

      document.getElementById("photoPreview").style.display = "none";
      document.getElementById("photoPlaceholder").style.display = "block";

      await loadStudents();
    } catch (error) {
      console.error("Registration error:", error);

      msg.style.color = "red";
      msg.textContent = error.message || "Server connection error.";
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
