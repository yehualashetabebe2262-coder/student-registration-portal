const express = require("express");
const mysql = require("mysql2");
const path = require("path");

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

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

// POST: Register new student
app.post("/students", (req, res) => {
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
            address
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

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
const PORT = process.env.PORT || 3006;

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
