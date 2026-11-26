// =====================================
// 1. GLOBAL PHOTO VARIABLES
// =====================================

let editCropper = null;
let croppedStudentPhoto = null;
let cropImageUrl = null;
let previewImageUrl = null;

// =====================================
// 2. LOAD PAGE
// =====================================

document.addEventListener("DOMContentLoaded", () => {
  loadStudentForEditing();

  // Cancel button
  document.getElementById("cancelBtn").addEventListener("click", () => {
    window.history.back();
  });

  // Initialize photo upload
  initializePhotoUpload();
});

// =====================================
// 3. LOAD SELECTED STUDENT
// =====================================

async function loadStudentForEditing() {
  const params = new URLSearchParams(window.location.search);
  const studentId = params.get("id");

  if (!studentId) {
    alert("Student ID is missing.");
    window.location.href = "dashboard.html";
    return;
  }

  try {
    const response = await fetch("/students");

    if (!response.ok) {
      throw new Error("Unable to load students.");
    }

    const students = await response.json();

    const student = students.find(
      (item) => String(item.student_id) === studentId,
    );

    if (!student) {
      alert("Student not found.");
      window.location.href = "dashboard.html";
      return;
    }

    fillEditForm(student);
  } catch (error) {
    console.error("Error loading student:", error);
    alert("Failed to load student information.");
  }
}

// =====================================
// 4. FILL EDIT FORM
// =====================================

function fillEditForm(student) {
  document.getElementById("first_name").value = student.first_name || "";

  document.getElementById("middle_name").value = student.middle_name || "";

  document.getElementById("last_name").value = student.last_name || "";

  document.getElementById("gender").value = student.gender || "";

  document.getElementById("date_of_birth").value = student.date_of_birth
    ? String(student.date_of_birth).split("T")[0]
    : "";

  document.getElementById("phone").value = student.phone || "";

  document.getElementById("email").value = student.email || "";

  document.getElementById("address").value = student.address || "";

  document.getElementById("department").value = student.department || "";

  document.getElementById("program").value = student.program || "";

  document.getElementById("year_level").value = student.year_level || "";

  document.getElementById("semester").value = student.semester || "";

  document.getElementById("academic_year").value = student.academic_year || "";

  // Display existing student photo
  const currentPhoto = document.getElementById("currentStudentPhoto");
  const placeholder = document.getElementById("currentPhotoPlaceholder");

  if (student.photo) {
    currentPhoto.src = `/${student.photo}`;
    currentPhoto.style.display = "block";
    placeholder.style.display = "none";

    currentPhoto.onerror = function () {
      currentPhoto.style.display = "none";
      placeholder.style.display = "block";
    };
  } else {
    currentPhoto.style.display = "none";
    placeholder.style.display = "block";
  }
}

// =====================================
// 5. INITIALIZE PHOTO UPLOAD
// =====================================

function initializePhotoUpload() {
  const photoInput = document.getElementById("editStudentPhoto");

  const cropImage = document.getElementById("editCropImage");

  const cropControls = document.getElementById("editCropControls");

  const cropButton = document.getElementById("editCropPhotoBtn");

  const cancelCropButton = document.getElementById("editCancelCropBtn");

  const photoPreview = document.getElementById("newStudentPhotoPreview");

  const previewPlaceholder = document.getElementById("newPhotoPlaceholder");

  // Select new photo
  photoInput.addEventListener("change", function () {
    const file = this.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image.");
      this.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must not exceed 5 MB.");
      this.value = "";
      return;
    }

    // Destroy previous cropper
    if (editCropper) {
      editCropper.destroy();
      editCropper = null;
    }

    if (cropImageUrl) {
      URL.revokeObjectURL(cropImageUrl);
    }

    cropImageUrl = URL.createObjectURL(file);

    cropImage.src = cropImageUrl;

    cropControls.style.display = "block";

    // Wait until image loads
    cropImage.onload = function () {
      editCropper = new Cropper(cropImage, {
        aspectRatio: 1,
        viewMode: 1,
        dragMode: "move",
        autoCropArea: 0.8,
        responsive: true,
      });
    };
  });

  // Crop selected photo
  cropButton.addEventListener("click", function () {
    if (!editCropper) {
      alert("Please select a photo first.");
      return;
    }

    const canvas = editCropper.getCroppedCanvas({
      width: 400,
      height: 400,
      imageSmoothingEnabled: true,
      imageSmoothingQuality: "high",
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

        // Display cropped preview
        if (previewImageUrl) {
          URL.revokeObjectURL(previewImageUrl);
        }

        previewImageUrl = URL.createObjectURL(blob);

        photoPreview.src = previewImageUrl;

        photoPreview.style.display = "block";

        previewPlaceholder.style.display = "none";

        // Hide crop controls
        cropControls.style.display = "none";

        editCropper.destroy();
        editCropper = null;

        if (cropImageUrl) {
          URL.revokeObjectURL(cropImageUrl);
          cropImageUrl = null;
        }
      },
      "image/jpeg",
      0.9,
    );
  });

  // Cancel photo cropping
  cancelCropButton.addEventListener("click", function () {
    if (editCropper) {
      editCropper.destroy();
      editCropper = null;
    }

    photoInput.value = "";

    croppedStudentPhoto = null;

    cropControls.style.display = "none";

    photoPreview.style.display = "none";

    previewPlaceholder.style.display = "block";

    if (cropImageUrl) {
      URL.revokeObjectURL(cropImageUrl);
      cropImageUrl = null;
    }

    if (previewImageUrl) {
      URL.revokeObjectURL(previewImageUrl);
      previewImageUrl = null;
    }
  });
}

// =====================================
// 6. UPDATE STUDENT
// =====================================

document
  .getElementById("editStudentForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();

    const params = new URLSearchParams(window.location.search);

    const studentId = params.get("id");

    const message = document.getElementById("editMessage");

    const saveButton = document.querySelector(".save-btn");

    // Prepare FormData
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

    formData.append("address", document.getElementById("address").value.trim());

    formData.append("department", document.getElementById("department").value);

    formData.append("program", document.getElementById("program").value);

    formData.append("year_level", document.getElementById("year_level").value);

    formData.append("semester", document.getElementById("semester").value);

    formData.append(
      "academic_year",
      document.getElementById("academic_year").value.trim(),
    );

    // Add new cropped photo only if selected
    if (croppedStudentPhoto) {
      formData.append("photo", croppedStudentPhoto);
    }

    try {
      saveButton.disabled = true;

      saveButton.textContent = "Saving...";

      const response = await fetch(`/students/${studentId}`, {
        method: "PUT",

        body: formData,
      });

      const responseText = await response.text();

      console.log("Server response:", responseText);

      if (!response.ok) {
        throw new Error(responseText || "Failed to update student.");
      }

      message.textContent = "Student updated successfully!";

      message.style.color = "green";

      // Return to profile page
      setTimeout(() => {
        window.location.href = `profile.html?id=${encodeURIComponent(studentId)}`;
      }, 1000);
    } catch (error) {
      console.error("Update error:", error);

      message.textContent = error.message || "Something went wrong.";

      message.style.color = "red";
    } finally {
      saveButton.disabled = false;

      saveButton.textContent = "Save Changes";
    }
  });
