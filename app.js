const express = require("express");
const mysql = require("mysql2");
const path = require("path");
const multer = require("multer");
const fs = require("fs");

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));
// =====================================
// STUDENT PHOTO UPLOAD CONFIGURATION
// =====================================

const uploadFolder = path.join(__dirname, "uploads");

// Create uploads folder if it doesn't exist
if (!fs.existsSync(uploadFolder)) {
  fs.mkdirSync(uploadFolder, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadFolder);
  },

  filename: function (req, file, cb) {
    const uniqueName =
      "student-" + Date.now() + path.extname(file.originalname);

    cb(null, uniqueName);
  },
});

const upload = multer({
  storage: storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
  },

  fileFilter: function (req, file, cb) {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed."));
    }
  },
});
// MySQL Connection
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "university",
});

// Connect to MySQL
db.connect((err) => {
  if (err) {
    console.error("MySQL connection failed:", err);
    return;
  }

  console.log("Connected to MySQL database!");
});

// Generate university ID
function generateUniversityID() {
  const year = new Date().getFullYear();
  const random = Math.floor(10000 + Math.random() * 90000);

  return `UNI-${year}-${random}`;
}

// GET: Load all students
app.get("/students", (req, res) => {
  const sql = `
        SELECT
            student_id,
            university_id,
            first_name,
            middle_name,
            last_name,
            gender,
            date_of_birth,
            phone,
            email,
            department,
            program,
            year_level,
            semester,
            academic_year,
            address,
            photo,
            created_at
        FROM students
        ORDER BY student_id DESC
    `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error loading students:", err);
      return res.status(500).json({
        message: "Failed to load students.",
      });
    }

    res.json(results);
  });
});

// POST: Register new student with profile photo
app.post("/students", upload.single("photo"), (req, res) => {
  const {
    first_name,
    middle_name,
    last_name,
    gender,
    date_of_birth,
    phone,
    email,
    department,
    program,
    year_level,
    semester,
    academic_year,
    address,
  } = req.body;

  // Validate required fields
  if (
    !first_name ||
    !last_name ||
    !gender ||
    !date_of_birth ||
    !phone ||
    !email ||
    !department ||
    !program ||
    !year_level ||
    !semester ||
    !academic_year ||
    !address
  ) {
    return res.status(400).json({
      message: "Please fill in all required fields.",
    });
  }

  const university_id = generateUniversityID();

  const fullName = `${first_name} ${middle_name || ""} ${last_name}`
    .replace(/\s+/g, " ")
    .trim();

  // Get uploaded photo path
  const photo = req.file ? `uploads/${req.file.filename}` : null;

  // Calculate age from date of birth
  const birthDate = new Date(`${date_of_birth}T00:00:00`);
  const today = new Date();

  let age = today.getFullYear() - birthDate.getFullYear();

  const monthDifference = today.getMonth() - birthDate.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  const sql = `
        INSERT INTO students (
            university_id,
            name,
            age,
            first_name,
            middle_name,
            last_name,
            gender,
            date_of_birth,
            phone,
            email,
            department,
            program,
            year_level,
            semester,
            academic_year,
            address,
            photo
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

  const values = [
    university_id,
    fullName,
    age,
    first_name,
    middle_name || null,
    last_name,
    gender,
    date_of_birth,
    phone,
    email,
    department,
    program,
    Number(year_level),
    semester,
    academic_year,
    address,
    photo,
  ];

  db.query(sql, values, (err, result) => {
    if (err) {
      console.error("Registration error:", err);

      return res.status(500).json({
        message: "Student registration failed.",
      });
    }

    res.status(201).json({
      message: "Student registered successfully!",
      university_id: university_id,
      student_id: result.insertId,
      photo: photo,
    });
  });
});
// GET: Dashboard statistics
app.get("/dashboard-stats", (req, res) => {
  const sql = `
        SELECT
            COUNT(*) AS totalStudents,
            SUM(CASE WHEN LOWER(gender) = 'male' THEN 1 ELSE 0 END) AS maleStudents,
            SUM(CASE WHEN LOWER(gender) = 'female' THEN 1 ELSE 0 END) AS femaleStudents,
            COUNT(DISTINCT department) AS totalDepartments
        FROM students
    `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Dashboard statistics error:", err);

      return res.status(500).json({
        message: "Unable to load dashboard statistics.",
      });
    }

    res.json(results[0]);
  });
});
// Start Server
const PORT = process.env.PORT || 3007;
// =====================================
// UPDATE STUDENT
// =====================================
// =====================================
// UPDATE STUDENT WITH PHOTO UPLOAD
// =====================================

app.put("/students/:id", upload.single("photo"), (req, res) => {
  const studentId = req.params.id;

  const {
    first_name,
    middle_name,
    last_name,
    gender,
    date_of_birth,
    phone,
    email,
    address,
    department,
    program,
    year_level,
    semester,
    academic_year,
  } = req.body;

  // Generate full name
  const fullName = [first_name, middle_name, last_name]
    .filter(Boolean)
    .join(" ");

  // Calculate age from date of birth
  const birthDate = new Date(date_of_birth);
  const today = new Date();

  let age = today.getFullYear() - birthDate.getFullYear();

  const monthDifference = today.getMonth() - birthDate.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  // Get uploaded photo path
  const photo = req.file ? `uploads/${req.file.filename}` : null;

  // Update student information and photo
  const sql = `
    UPDATE students
    SET
      name = ?,
      first_name = ?,
      middle_name = ?,
      last_name = ?,
      gender = ?,
      date_of_birth = ?,
      age = ?,
      phone = ?,
      email = ?,
      address = ?,
      department = ?,
      program = ?,
      year_level = ?,
      semester = ?,
      academic_year = ?,
      photo = COALESCE(?, photo)
    WHERE student_id = ?
  `;

  const values = [
    fullName,
    first_name,
    middle_name,
    last_name,
    gender,
    date_of_birth,
    age,
    phone,
    email,
    address,
    department,
    program,
    year_level,
    semester,
    academic_year,
    photo,
    studentId,
  ];

  db.query(sql, values, (err, result) => {
    if (err) {
      console.error("Student update error:", err);

      return res.status(500).json({
        message: "Failed to update student.",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Student not found.",
      });
    }

    res.json({
      message: "Student information updated successfully!",
      photo: photo,
    });
  });
});
// DELETE Student
app.delete("/students/:id", (req, res) => {
  const studentId = req.params.id;

  // First, find the student's photo
  const selectSql = "SELECT photo FROM students WHERE student_id = ?";

  db.query(selectSql, [studentId], (err, results) => {
    if (err) {
      console.error("Error finding student:", err);
      return res.status(500).json({
        message: "Unable to find student.",
      });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "Student not found.",
      });
    }

    const studentPhoto = results[0].photo;

    // Delete the student from the database
    const deleteSql = "DELETE FROM students WHERE student_id = ?";

    db.query(deleteSql, [studentId], (err) => {
      if (err) {
        console.error("Error deleting student:", err);
        return res.status(500).json({
          message: "Unable to delete student.",
        });
      }

      // Delete the student's photo if one exists
      if (studentPhoto && studentPhoto.startsWith("uploads/")) {
        const photoPath = path.join(
          __dirname,
          "uploads",
          path.basename(studentPhoto),
        );

        fs.unlink(photoPath, (err) => {
          if (err && err.code !== "ENOENT") {
            console.error("Error deleting student photo:", err);
          }
        });
      }

      res.json({
        message: "Student deleted successfully!",
      });
    });
  });
});
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
