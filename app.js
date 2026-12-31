const crypto = require("crypto");
const express = require("express");
const mysql = require("mysql2");
const path = require("path");
const multer = require("multer");
const fs = require("fs");
const bcrypt = require("bcryptjs");

const session = require("express-session");
const XLSX = require("xlsx");
const PDFDocument = require("pdfkit");

require("dotenv").config();

const app = express();

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 30 * 60 * 1000,
    },
  }),
);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// =====================================
// PROTECT ADMIN PAGES
// =====================================

app.use((req, res, next) => {
  const protectedPages = [
    "/",
    "/index.html",
    "/dashboard.html",
    "/profile.html",
    "/edit-student.html",
    "/admin-profile.html",
  ];

  if (protectedPages.includes(req.path) && !req.session.adminId) {
    return res.redirect("/login.html");
  }

  next();
});
// =====================================
// ADMIN AUTHENTICATION MIDDLEWARE
// =====================================

function requireAdmin(req, res, next) {
  if (!req.session.adminId) {
    return res.status(401).json({
      message: "Unauthorized. Please log in.",
    });
  }

  next();
}
// Protect routes that require teacher login
function requireTeacher(req, res, next) {
  if (!req.session.teacherId) {
    return res.status(401).json({
      message: "Unauthorized. Please log in as a teacher.",
    });
  }

  next();
}
// Protect routes that require student login
function requireStudent(req, res, next) {
  if (!req.session.studentId) {
    return res.status(401).json({
      message: "Unauthorized. Please log in as a student.",
    });
  }

  next();
}
app.use(express.static(path.join(__dirname)));
// =====================================
// STUDENT PHOTO UPLOAD CONFIGURATION
// =====================================
// =====================================
// ADMIN LOGIN
// =====================================

app.post("/admin/login", (req, res) => {
  const { email, password } = req.body;

  // Check required fields
  if (!email || !password) {
    return res.status(400).json({
      message: "Please enter your email and password.",
    });
  }

  // Find admin by email
  const sql = "SELECT * FROM admins WHERE email = ?";

  db.query(sql, [email], async (err, results) => {
    if (err) {
      console.error("Admin login error:", err);

      return res.status(500).json({
        message: "Server error. Please try again.",
      });
    }

    // Check if admin exists
    if (results.length === 0) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    const admin = results[0];

    // Compare entered password with stored hash
    const passwordMatch = await bcrypt.compare(password, admin.password);

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    // Regenerate session after successful authentication
    req.session.regenerate((sessionError) => {
      if (sessionError) {
        console.error(sessionError);

        return res.status(500).json({
          message: "Unable to create login session.",
        });
      }

      req.session.adminId = admin.admin_id;
      req.session.adminUsername = admin.username;
      req.session.adminEmail = admin.email;

      res.json({
        message: "Login successful!",
        username: admin.username,
      });
    });
  });
});
// Teacher Login
app.post("/teacher/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      message: "Please enter your username and password.",
    });
  }

  const sql = `
        SELECT
            account_id,
            teacher_id,
            username,
            password,
            account_status,
            must_change_password
        FROM teacher_accounts
        WHERE username = ?
    `;

  db.query(sql, [username], async (err, results) => {
    if (err) {
      console.error("Teacher login error:", err);

      return res.status(500).json({
        message: "Server error. Please try again.",
      });
    }

    if (results.length === 0) {
      return res.status(401).json({
        message: "Invalid username or password.",
      });
    }

    const teacher = results[0];

    if (teacher.account_status !== "Active") {
      return res.status(403).json({
        message: "Your teacher account is inactive.",
      });
    }

    try {
      const passwordMatch = await bcrypt.compare(password, teacher.password);

      if (!passwordMatch) {
        return res.status(401).json({
          message: "Invalid username or password.",
        });
      }

      req.session.regenerate((sessionError) => {
        if (sessionError) {
          console.error(sessionError);

          return res.status(500).json({
            message: "Unable to create login session.",
          });
        }

        req.session.teacherId = teacher.teacher_id;
        req.session.teacherAccountId = teacher.account_id;
        req.session.teacherUsername = teacher.username;

        res.json({
          message: "Teacher login successful!",
          must_change_password: teacher.must_change_password === 1,
        });
      });
    } catch (error) {
      console.error("Teacher password verification error:", error);

      res.status(500).json({
        message: "Unable to verify password.",
      });
    }
  });
});
// =====================================
// STUDENT LOGIN
// =====================================

app.post("/student/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      message: "Please enter your username and password.",
    });
  }

  const sql = `
        SELECT
            account_id,
            student_id,
            username,
            password,
            account_status,
            must_change_password
        FROM student_accounts
        WHERE username = ?
    `;

  db.query(sql, [username], async (err, results) => {
    if (err) {
      console.error("Student login error:", err);

      return res.status(500).json({
        message: "Server error. Please try again.",
      });
    }

    if (results.length === 0) {
      return res.status(401).json({
        message: "Invalid username or password.",
      });
    }

    const student = results[0];

    if (student.account_status !== "Active") {
      return res.status(403).json({
        message: "Your student account is inactive.",
      });
    }

    try {
      const passwordMatch = await bcrypt.compare(password, student.password);

      if (!passwordMatch) {
        return res.status(401).json({
          message: "Invalid username or password.",
        });
      }

      req.session.regenerate((sessionError) => {
        if (sessionError) {
          console.error(sessionError);

          return res.status(500).json({
            message: "Unable to create login session.",
          });
        }

        req.session.studentId = student.student_id;
        req.session.studentAccountId = student.account_id;
        req.session.studentUsername = student.username;

        res.json({
          message: "Student login successful!",
          must_change_password: student.must_change_password === 1,
        });
      });
    } catch (error) {
      console.error("Student password verification error:", error);

      res.status(500).json({
        message: "Unable to verify password.",
      });
    }
  });
});
// Teacher Change Password
app.post("/teacher/change-password", requireTeacher, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      message: "Please enter your current and new passwords.",
    });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({
      message: "New password must contain at least 8 characters.",
    });
  }

  try {
    // Find the logged-in teacher's account
    const sql = `
            SELECT account_id, password
            FROM teacher_accounts
            WHERE teacher_id = ?
        `;

    db.query(sql, [req.session.teacherId], async (err, results) => {
      if (err) {
        console.error("Password lookup error:", err);

        return res.status(500).json({
          message: "Unable to retrieve teacher account.",
        });
      }

      if (results.length === 0) {
        return res.status(404).json({
          message: "Teacher account not found.",
        });
      }

      const account = results[0];

      // Verify current password
      const passwordMatch = await bcrypt.compare(
        currentPassword,
        account.password,
      );

      if (!passwordMatch) {
        return res.status(401).json({
          message: "Your current password is incorrect.",
        });
      }

      // Hash the new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      const updateSql = `
                UPDATE teacher_accounts
                SET password = ?,
                    must_change_password = 0
                WHERE account_id = ?
            `;

      db.query(
        updateSql,
        [hashedPassword, account.account_id],
        (updateError) => {
          if (updateError) {
            console.error("Password update error:", updateError);

            return res.status(500).json({
              message: "Unable to update password.",
            });
          }

          res.json({
            message: "Password changed successfully!",
            must_change_password: false,
          });
        },
      );
    });
  } catch (error) {
    console.error("Password change error:", error);

    res.status(500).json({
      message: "Unable to change password.",
    });
  }
});
// =====================================
// STUDENT CHANGE PASSWORD
// =====================================

app.post("/student/change-password", requireStudent, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      message: "Please enter your current and new passwords.",
    });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({
      message: "New password must contain at least 8 characters.",
    });
  }

  try {
    // Find the logged-in student's account
    const sql = `
            SELECT account_id, password
            FROM student_accounts
            WHERE student_id = ?
        `;

    db.query(sql, [req.session.studentId], async (err, results) => {
      if (err) {
        console.error("Student password lookup error:", err);

        return res.status(500).json({
          message: "Unable to retrieve student account.",
        });
      }

      if (results.length === 0) {
        return res.status(404).json({
          message: "Student account not found.",
        });
      }

      try {
        const account = results[0];

        // Verify current password
        const passwordMatch = await bcrypt.compare(
          currentPassword,
          account.password,
        );

        if (!passwordMatch) {
          return res.status(401).json({
            message: "Your current password is incorrect.",
          });
        }

        // Hash the new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        const updateSql = `
                    UPDATE student_accounts
                    SET password = ?,
                        must_change_password = 0
                    WHERE account_id = ?
                `;

        db.query(
          updateSql,
          [hashedPassword, account.account_id],
          (updateError) => {
            if (updateError) {
              console.error("Student password update error:", updateError);

              return res.status(500).json({
                message: "Unable to update password.",
              });
            }

            res.json({
              message: "Password changed successfully!",
              must_change_password: false,
            });
          },
        );
      } catch (error) {
        console.error("Student password change error:", error);

        res.status(500).json({
          message: "Unable to change password.",
        });
      }
    });
  } catch (error) {
    console.error("Student password change error:", error);

    res.status(500).json({
      message: "Unable to change password.",
    });
  }
});
// =====================================
// ADMIN LOGOUT
// =====================================

// =====================================
// GET LOGGED-IN ADMIN INFORMATION
// =====================================

app.get("/admin/me", requireAdmin, (req, res) => {
  res.json({
    adminId: req.session.adminId,
    username: req.session.adminUsername,
    email: req.session.adminEmail,
  });
});

// =====================================
// CHANGE ADMIN PASSWORD
// =====================================

app.post("/admin/change-password", requireAdmin, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      message: "Please fill in all password fields.",
    });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({
      message: "New password must be at least 8 characters long.",
    });
  }

  try {
    const sql = "SELECT password FROM admins WHERE admin_id = ?";

    db.query(sql, [req.session.adminId], async (err, results) => {
      if (err) {
        console.error("Password lookup error:", err);
        return res.status(500).json({
          message: "Server error. Please try again.",
        });
      }

      if (results.length === 0) {
        return res.status(404).json({
          message: "Administrator account not found.",
        });
      }

      const passwordMatch = await bcrypt.compare(
        currentPassword,
        results[0].password,
      );

      if (!passwordMatch) {
        return res.status(401).json({
          message: "Current password is incorrect.",
        });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);

      const updateSql = "UPDATE admins SET password = ? WHERE admin_id = ?";

      db.query(
        updateSql,
        [hashedPassword, req.session.adminId],
        (updateErr) => {
          if (updateErr) {
            console.error("Password update error:", updateErr);
            return res.status(500).json({
              message: "Unable to update password.",
            });
          }

          res.json({
            message: "Password changed successfully!",
          });
        },
      );
    });
  } catch (error) {
    console.error("Change password error:", error);

    res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});
// =====================================
// UPDATE ADMIN PROFILE
// =====================================

app.put("/admin/update-profile", requireAdmin, (req, res) => {
  const { username, email } = req.body;

  // Validate input
  if (!username || !email) {
    return res.status(400).json({
      message: "Please fill in all fields.",
    });
  }

  const cleanUsername = username.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanUsername.length < 3) {
    return res.status(400).json({
      message: "Username must contain at least 3 characters.",
    });
  }

  const sql = `
        UPDATE admins
        SET username = ?, email = ?
        WHERE admin_id = ?
    `;

  db.query(
    sql,
    [cleanUsername, cleanEmail, req.session.adminId],
    (err, result) => {
      if (err) {
        console.error("Admin profile update error:", err);

        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({
            message: "This email address is already in use.",
          });
        }

        return res.status(500).json({
          message: "Unable to update admin profile.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Administrator account not found.",
        });
      }

      // Update the current login session
      req.session.adminUsername = cleanUsername;
      req.session.adminEmail = cleanEmail;

      res.json({
        message: "Admin profile updated successfully!",
        username: cleanUsername,
        email: cleanEmail,
      });
    },
  );
});
app.post("/admin/logout", requireAdmin, (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Logout error:", err);

      return res.status(500).json({
        message: "Unable to log out.",
      });
    }

    res.clearCookie("connect.sid");

    res.json({
      message: "Logged out successfully!",
    });
  });
});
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
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3307,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "high_school",

  ssl: process.env.DB_HOST ? { minVersion: "TLSv1.2" } : undefined,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  connectTimeout: 20000,
});
// =====================================
// DATABASE QUERY HELPER
// =====================================

function queryDatabase(sql, params = [], connection = db) {
  return new Promise((resolve, reject) => {
    connection.query(sql, params, (error, results) => {
      if (error) {
        reject(error);
      } else {
        resolve(results);
      }
    });
  });
}

// =====================================
// DATABASE TRANSACTION HELPER
// =====================================

function runTransaction(callback) {
  return new Promise((resolve, reject) => {
    db.getConnection((error, connection) => {
      if (error) {
        return reject(error);
      }

      connection.beginTransaction(async (beginError) => {
        if (beginError) {
          connection.release();
          return reject(beginError);
        }

        try {
          const result = await callback(connection);

          connection.commit((commitError) => {
            if (commitError) {
              return connection.rollback(() => {
                connection.release();
                reject(commitError);
              });
            }

            connection.release();
            resolve(result);
          });
        } catch (error) {
          connection.rollback(() => {
            connection.release();
            reject(error);
          });
        }
      });
    });
  });
}
// =====================================
// ANNUAL PROMOTION RESULTS CALCULATOR
// =====================================

async function calculatePromotionResults(
  academicYearId,
  gradeNumber = null,
  connection = db,
) {
  const query = (sql, params = []) =>
  queryDatabase(sql, params, connection);
  const semesters = await query(
    `SELECT id, semester_name
     FROM semesters
     WHERE academic_year_id = ?`,
    [academicYearId],
  );

  const firstSemester = semesters.find(
    (item) => item.semester_name === "First Semester",
  );

  const secondSemester = semesters.find(
    (item) => item.semester_name === "Second Semester",
  );

  if (!firstSemester || !secondSemester || semesters.length !== 2) {
    throw new Error("Both semesters must exist exactly once.");
  }

  const students = await queryDatabase(
    `SELECT
       h.id AS history_id,
       h.student_id,
       h.grade_id,
       h.section_id,
       s.student_number,
       s.first_name,
       s.middle_name,
       s.last_name,
       g.grade_number,
       sec.section_name
     FROM student_academic_history h
     JOIN students s ON s.id = h.student_id
     JOIN grades g ON g.id = h.grade_id
     LEFT JOIN sections sec ON sec.id = h.section_id
     WHERE h.academic_year_id = ?
  AND h.enrollment_status = 'Enrolled'
  AND s.student_status = 'Active'
  AND (? IS NULL OR g.grade_number = ?)
     ORDER BY s.student_number`,
    [academicYearId, gradeNumber, gradeNumber],
  );

  const results = [];

  for (const student of students) {
    if (!student.section_id) {
      throw new Error(`Student ${student.student_number} has no section.`);
    }

    const subjects = await queryDatabase(
      `SELECT id
       FROM grade_subjects
       WHERE grade_id = ?`,
      [student.grade_id],
    );

    if (subjects.length === 0) {
      throw new Error(
        `No subjects configured for Grade ${student.grade_number}.`,
      );
    }

    const semesterAverages = [];

    for (const semester of [firstSemester, secondSemester]) {
      let subjectTotal = 0;

      for (const subject of subjects) {
        const components = await queryDatabase(
          `SELECT id, weight_percentage
           FROM assessment_components
           WHERE grade_subject_id = ?
             AND semester_id = ?`,
          [subject.id, semester.id],
        );

        const weightTotal = components.reduce(
          (sum, component) => sum + Number(component.weight_percentage),
          0,
        );

        if (components.length !== 3 || Math.abs(weightTotal - 100) > 0.001) {
          throw new Error(
            `${student.student_number}: incomplete assessment configuration for subject ${subject.id}, ${semester.semester_name}.`,
          );
        }

        const assignments = await queryDatabase(
          `SELECT id
           FROM teacher_assignments
           WHERE grade_subject_id = ?
             AND section_id = ?
             AND semester_id = ?`,
          [subject.id, student.section_id, semester.id],
        );

        if (assignments.length !== 1) {
          throw new Error(
            `${student.student_number}: missing or duplicate teacher assignment for subject ${subject.id}.`,
          );
        }

        const marks = await queryDatabase(
          `SELECT
             ac.id AS component_id,
             ac.weight_percentage,
             sm.marks_obtained
           FROM assessment_components ac
           LEFT JOIN student_marks sm
             ON sm.assessment_component_id = ac.id
             AND sm.teacher_assignment_id = ?
             AND sm.student_academic_history_id = ?
           WHERE ac.grade_subject_id = ?
             AND ac.semester_id = ?`,
          [assignments[0].id, student.history_id, subject.id, semester.id],
        );

        if (
          marks.length !== components.length ||
          marks.some((mark) => mark.marks_obtained === null)
        ) {
          throw new Error(
            `${student.student_number}: missing marks for subject ${subject.id}, ${semester.semester_name}.`,
          );
        }

        const total = marks.reduce(
          (sum, mark) => sum + Number(mark.marks_obtained),
          0,
        );

        if (
          marks.some(
            (mark) =>
              Number(mark.marks_obtained) < 0 ||
              Number(mark.marks_obtained) > Number(mark.weight_percentage),
          )
        ) {
          throw new Error(
            `${student.student_number}: invalid marks for subject ${subject.id}.`,
          );
        }

        subjectTotal += total;
      }

      semesterAverages.push(subjectTotal / subjects.length);
    }

    const annualAverage = (semesterAverages[0] + semesterAverages[1]) / 2;

    let decision;

    if (Number(student.grade_number) === 12) {
      decision = "Completed";
    } else if (annualAverage >= 50) {
      decision = "Promote";
    } else {
      decision = "Repeat";
    }

    results.push({
      ...student,
      first_semester_average: Number(semesterAverages[0].toFixed(2)),
      second_semester_average: Number(semesterAverages[1].toFixed(2)),
      annual_average: Number(annualAverage.toFixed(2)),
      decision,
    });
  }

  return results;
}

db.getConnection((err, connection) => {
  if (err) {
    console.error("MySQL connection failed:", err);
    return;
  }

  console.log("Connected to MySQL database!");
  connection.release();
});
// Generate university ID
function generateUniversityID() {
  const year = new Date().getFullYear();
  const random = Math.floor(10000 + Math.random() * 90000);

  return `UNI-${year}-${random}`;
}

// GET: Load all students
app.get("/students", requireAdmin, (req, res) => {
  const sql = `
    SELECT
      s.id,
      s.student_number,
      s.first_name,
      s.middle_name,
      s.last_name,
      s.gender,
      s.date_of_birth,
      s.phone,
      s.email,
      s.address,
      s.photo,
      s.grade_id,
      g.grade_number,
      s.section_id,
      sec.section_name,
      s.enrollment_date,
      s.student_status,
      s.created_at
    FROM students s
    JOIN grades g ON s.grade_id = g.id
    LEFT JOIN sections sec ON s.section_id = sec.id
    ORDER BY s.id DESC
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
// =====================================
// EXPORT STUDENTS TO EXCEL
// =====================================

app.get("/students/export-excel", requireAdmin, (req, res) => {
  const sql = `
        SELECT
            student_id AS "Student ID",
            university_id AS "University ID",
            first_name AS "First Name",
            middle_name AS "Middle Name",
            last_name AS "Last Name",
            gender AS "Gender",
            date_of_birth AS "Date of Birth",
            age AS "Age",
            phone AS "Phone",
            email AS "Email",
            department AS "Department",
            program AS "Program",
            year_level AS "Year Level",
            semester AS "Semester",
            academic_year AS "Academic Year",
            address AS "Address",
            created_at AS "Registration Date"
        FROM students
        ORDER BY student_id DESC
    `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Excel export error:", err);

      return res.status(500).json({
        message: "Unable to export student records.",
      });
    }

    try {
      // Convert student records into an Excel worksheet
      const worksheet = XLSX.utils.json_to_sheet(results);

      // Create a new Excel workbook
      const workbook = XLSX.utils.book_new();

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, "Student Records");

      // Generate Excel file buffer
      const excelBuffer = XLSX.write(workbook, {
        type: "buffer",
        bookType: "xlsx",
      });

      // Send Excel file to browser
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="Student_Records.xlsx"',
      );

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );

      res.send(excelBuffer);
    } catch (error) {
      console.error("Excel generation error:", error);

      res.status(500).json({
        message: "Unable to generate Excel file.",
      });
    }
  });
});
// =====================================
// EXPORT STUDENTS TO PDF
// =====================================

app.get("/students/export-pdf", requireAdmin, (req, res) => {
  const sql = `
        SELECT
            university_id,
            first_name,
            middle_name,
            last_name,
            department,
            program,
            year_level,
            phone,
            email
        FROM students
        ORDER BY student_id DESC
    `;

  db.query(sql, (err, students) => {
    if (err) {
      console.error("PDF export database error:", err);

      return res.status(500).json({
        message: "Unable to retrieve student records.",
      });
    }

    try {
      const doc = new PDFDocument({
        size: "A4",
        layout: "landscape",
        margin: 35,
      });

      res.setHeader(
        "Content-Disposition",
        'attachment; filename="Student_Records.pdf"',
      );

      res.setHeader("Content-Type", "application/pdf");

      doc.pipe(res);

      // Report heading
      doc
        .fontSize(20)
        .font("Helvetica-Bold")
        .text("STUDENT MANAGEMENT SYSTEM", {
          align: "center",
        });

      doc.moveDown(0.5);

      doc.fontSize(14).font("Helvetica").text("Student Records Report", {
        align: "center",
      });

      doc.moveDown();

      doc.fontSize(9).text(`Total Students: ${students.length}`, {
        align: "left",
      });

      doc.text(`Generated: ${new Date().toLocaleDateString()}`);

      doc.moveDown();

      // Table columns
      const columns = [
        { label: "University ID", width: 85 },
        { label: "Student Name", width: 130 },
        { label: "Department", width: 115 },
        { label: "Program", width: 110 },
        { label: "Year", width: 45 },
        { label: "Phone", width: 85 },
        { label: "Email", width: 145 },
      ];

      const startX = 35;
      const rowHeight = 25;
      let currentY = doc.y;

      // Draw table header
      doc.font("Helvetica-Bold").fontSize(8);

      let currentX = startX;

      columns.forEach((column) => {
        doc
          .rect(currentX, currentY, column.width, rowHeight)
          .fillAndStroke("#e5e7eb", "#9ca3af");

        doc
          .fillColor("#111827")
          .text(column.label, currentX + 4, currentY + 8, {
            width: column.width - 8,
            height: rowHeight,
          });

        currentX += column.width;
      });

      currentY += rowHeight;

      // Draw student rows
      doc.font("Helvetica").fontSize(7);

      students.forEach((student) => {
        // Create new page if necessary
        if (currentY + rowHeight > doc.page.height - 35) {
          doc.addPage();

          currentY = 35;

          // Repeat table header on new page
          currentX = startX;

          doc.font("Helvetica-Bold").fontSize(8);

          columns.forEach((column) => {
            doc
              .rect(currentX, currentY, column.width, rowHeight)
              .fillAndStroke("#e5e7eb", "#9ca3af");

            doc
              .fillColor("#111827")
              .text(column.label, currentX + 4, currentY + 8, {
                width: column.width - 8,
                height: rowHeight,
              });

            currentX += column.width;
          });

          currentY += rowHeight;
          doc.font("Helvetica").fontSize(7);
        }

        const fullName = [
          student.first_name,
          student.middle_name,
          student.last_name,
        ]
          .filter(Boolean)
          .join(" ");

        const rowData = [
          student.university_id || "",
          fullName,
          student.department || "",
          student.program || "",
          student.year_level || "",
          student.phone || "",
          student.email || "",
        ];

        currentX = startX;

        rowData.forEach((value, index) => {
          doc
            .rect(currentX, currentY, columns[index].width, rowHeight)
            .stroke("#d1d5db");

          doc
            .fillColor("#374151")
            .text(String(value), currentX + 4, currentY + 7, {
              width: columns[index].width - 8,
              height: rowHeight - 4,
              ellipsis: true,
            });

          currentX += columns[index].width;
        });

        currentY += rowHeight;
      });

      doc.end();
    } catch (error) {
      console.error("PDF generation error:", error);

      if (!res.headersSent) {
        res.status(500).json({
          message: "Unable to generate PDF report.",
        });
      }
    }
  });
});
// POST: Register new high school student with profile photo
app.post("/students", requireAdmin, upload.single("photo"), (req, res) => {
  const {
    first_name,
    middle_name,
    last_name,
    gender,
    date_of_birth,
    phone,
    email,
    grade_id,
    section_id,
    enrollment_date,
    address,
  } = req.body;
  // Validate Ethiopian student phone number
  const submittedPhone =
    typeof phone === "string" ? phone.replace(/[\s-]/g, "") : "";

  const validLocalPhone = /^0[79]\d{8}$/;
  const validInternationalPhone = /^\+251[79]\d{8}$/;

  let normalizedPhone = "";

  if (validLocalPhone.test(submittedPhone)) {
    normalizedPhone = "+251" + submittedPhone.substring(1);
  } else if (validInternationalPhone.test(submittedPhone)) {
    normalizedPhone = submittedPhone;
  } else {
    return res.status(400).json({
      message:
        "A valid Ethiopian mobile number is required (09XXXXXXXX, 07XXXXXXXX, +2519XXXXXXXX, or +2517XXXXXXXX).",
    });
  }

  // Validate required fields
  if (
    !first_name ||
    !last_name ||
    !gender ||
    !date_of_birth ||
    !grade_id ||
    !section_id ||
    !enrollment_date ||
    !address
  ) {
    return res.status(400).json({
      message: "Please complete all required fields.",
    });
  }

  // Get uploaded photo path
  const photo = req.file ? `uploads/${req.file.filename}` : null;

  // Validate date of birth
  const birthDate = new Date(`${date_of_birth}T00:00:00`);
  const today = new Date();

  if (Number.isNaN(birthDate.getTime()) || birthDate > today) {
    return res.status(400).json({
      message: "Please enter a valid date of birth.",
    });
  }

  // Validate grade
  const gradeNumber = Number(grade_id);

  if (!Number.isInteger(gradeNumber) || gradeNumber < 1) {
    return res.status(400).json({
      message: "Please select a valid grade.",
    });
  }

  // Validate section
  const sectionNumber = Number(section_id);

  if (!Number.isInteger(sectionNumber) || sectionNumber < 1) {
    return res.status(400).json({
      message: "Please select a valid section.",
    });
  }

  // Check whether section belongs to selected grade
  const sectionCheckSql = `
    SELECT id
    FROM sections
    WHERE id = ? AND grade_id = ?
  `;

  db.query(
    sectionCheckSql,
    [sectionNumber, gradeNumber],
    (sectionErr, sectionResults) => {
      if (sectionErr) {
        console.error("Section validation error:", sectionErr);

        return res.status(500).json({
          message: "Failed to validate student section.",
        });
      }

      if (sectionResults.length === 0) {
        return res.status(400).json({
          message:
            "The selected section does not belong to the selected grade.",
        });
      }

      // Insert student only after section validation succeeds
      const sql = `
        INSERT INTO students (
          student_number,
          first_name,
          middle_name,
          last_name,
          gender,
          date_of_birth,
          phone,
          email,
          address,
          photo,
          grade_id,
          section_id,
          enrollment_date
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const temporaryNumber = `TEMP-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

      const values = [
        temporaryNumber,
        first_name.trim(),
        middle_name ? middle_name.trim() : null,
        last_name.trim(),
        gender,
        date_of_birth,
        normalizedPhone,
        email ? email.trim() : null,
        address.trim(),
        photo,
        gradeNumber,
        sectionNumber,
        enrollment_date,
      ];

      db.query(sql, values, (err, result) => {
        if (err) {
          console.error("Student registration error:", err);

          if (err.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
              message:
                "This email address or student number is already registered.",
            });
          }

          return res.status(500).json({
            message: "Student registration failed.",
          });
        }

        const studentId = result.insertId;

        const studentNumber = `HSRP-STU${String(studentId).padStart(4, "0")}`;

        const updateSql = `
          UPDATE students
          SET student_number = ?
          WHERE id = ?
        `;

        db.query(updateSql, [studentNumber, studentId], (updateErr) => {
          if (updateErr) {
            console.error("Student number update error:", updateErr);

            return res.status(500).json({
              message:
                "Student was registered, but student number generation failed. Please contact the administrator.",
            });
          }

          res.status(201).json({
            message: "Student registered successfully!",
            student_number: studentNumber,
            student_id: studentId,
            photo: photo,
          });
        });
      });
    },
  );
});
// GET: Dashboard statistics
app.get("/dashboard-stats", requireAdmin, (req, res) => {
  const sql = `
    SELECT
      (SELECT COUNT(*) FROM students) AS totalStudents,

      (SELECT COUNT(*) FROM students
       WHERE LOWER(gender) = 'male') AS maleStudents,

      (SELECT COUNT(*) FROM students
       WHERE LOWER(gender) = 'female') AS femaleStudents,

      (SELECT COUNT(*) FROM grades) AS totalGrades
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
const PORT = process.env.PORT || 3008;

// =====================================
// UPDATE STUDENT WITH PHOTO UPLOAD
// =====================================

app.put("/students/:id", requireAdmin, upload.single("photo"), (req, res) => {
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
    grade_id,
    section_id,
  } = req.body;

  // Validate required fields
  if (
    !first_name ||
    !last_name ||
    !gender ||
    !date_of_birth ||
    !phone ||
    !email ||
    !address ||
    !grade_id ||
    !section_id
  ) {
    return res.status(400).json({
      message: "Please complete all required student fields.",
    });
  }

  // Generate full name
  const fullName = [first_name, middle_name, last_name]
    .filter(Boolean)
    .join(" ");

  // Get uploaded photo path
  const photo = req.file ? `uploads/${req.file.filename}` : null;

  // Update student information
  const sql = `
    UPDATE students
    SET
      first_name = ?,
      middle_name = ?,
      last_name = ?,
      gender = ?,
      date_of_birth = ?,
      phone = ?,
      email = ?,
      address = ?,
      grade_id = ?,
      section_id = ?,
      photo = COALESCE(?, photo)
    WHERE id = ?
  `;

  const values = [
    first_name,
    middle_name || null,
    last_name,
    gender,
    date_of_birth,
    phone,
    email,
    address,
    grade_id,
    section_id,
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
    });
  });
});

// DELETE Student
app.delete("/students/:id", requireAdmin, (req, res) => {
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
// GET: Load all grades
app.get("/grades", requireAdmin, (req, res) => {
  const sql = `
    SELECT id, grade_number
    FROM grades
    ORDER BY grade_number ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error loading grades:", err);
      return res.status(500).json({
        message: "Failed to load grades.",
      });
    }

    res.json(results);
  });
});
// GET: Load sections for a specific grade
app.get("/grades/:gradeId/sections", requireAdmin, (req, res) => {
  const gradeId = req.params.gradeId;

  const sql = `
    SELECT
      sections.id,
      sections.section_name,
      sections.grade_id,
      grades.grade_number
    FROM sections
    JOIN grades ON sections.grade_id = grades.id
    WHERE sections.grade_id = ?
    ORDER BY sections.section_name ASC
  `;

  db.query(sql, [gradeId], (err, results) => {
    if (err) {
      console.error("Error loading sections:", err);
      return res.status(500).json({
        message: "Failed to load sections.",
      });
    }

    res.json(results);
  });
});
// GET: Load all sections
app.get("/sections", requireAdmin, (req, res) => {
  const sql = `
    SELECT
      s.id,
      s.grade_id,
      s.section_name,
      g.grade_number
    FROM sections s
    JOIN grades g ON s.grade_id = g.id
    ORDER BY g.grade_number ASC, s.section_name ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error loading sections:", err);
      return res.status(500).json({
        message: "Failed to load sections.",
      });
    }

    res.json(results);
  });
});
// POST: Create a new section
app.post("/sections", requireAdmin, (req, res) => {
  const { grade_id, section_name } = req.body;

  if (!grade_id || !section_name || !section_name.trim()) {
    return res.status(400).json({
      message: "Grade and section name are required.",
    });
  }

  const sql = `
    INSERT INTO sections (grade_id, section_name)
    VALUES (?, ?)
  `;

  db.query(sql, [grade_id, section_name.trim()], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message: "This section already exists for this grade.",
        });
      }

      if (err.code === "ER_NO_REFERENCED_ROW_2") {
        return res.status(400).json({
          message: "The selected grade does not exist.",
        });
      }

      console.error("Error creating section:", err);

      return res.status(500).json({
        message: "Failed to create section.",
      });
    }

    res.status(201).json({
      message: "Section created successfully.",
      section_id: result.insertId,
    });
  });
});
// PUT: Update an existing section
app.put("/sections/:id", requireAdmin, (req, res) => {
  const sectionId = req.params.id;
  const { section_name } = req.body;

  if (!section_name || !section_name.trim()) {
    return res.status(400).json({
      message: "Section name is required.",
    });
  }

  const sql = `
    UPDATE sections
    SET section_name = ?
    WHERE id = ?
  `;

  db.query(sql, [section_name.trim(), sectionId], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message: "This section already exists for this grade.",
        });
      }

      console.error("Error updating section:", err);

      return res.status(500).json({
        message: "Failed to update section.",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Section not found.",
      });
    }

    res.json({
      message: "Section updated successfully.",
    });
  });
});
// DELETE: Remove an existing section
app.delete("/sections/:id", requireAdmin, (req, res) => {
  const sectionId = req.params.id;

  const sql = `
    DELETE FROM sections
    WHERE id = ?
  `;

  db.query(sql, [sectionId], (err, result) => {
    if (err) {
      if (err.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(409).json({
          message:
            "Cannot delete this section because it is being used by students or teacher assignments.",
        });
      }

      console.error("Error deleting section:", err);

      return res.status(500).json({
        message: "Failed to delete section.",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Section not found.",
      });
    }

    res.json({
      message: "Section deleted successfully.",
    });
  });
});
// GET: Load all subjects
app.get("/subjects", requireAdmin, (req, res) => {
  const sql = `
    SELECT
      subject_id,
      subject_code,
      subject_name,
      description,
      created_at
    FROM subjects
    ORDER BY subject_name ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error loading subjects:", err);

      return res.status(500).json({
        message: "Failed to load subjects.",
      });
    }

    res.json(results);
  });
});
// POST: Create a new subject
app.post("/subjects", requireAdmin, (req, res) => {
  const { subject_code, subject_name, description } = req.body;

  if (
    !subject_code ||
    !subject_code.trim() ||
    !subject_name ||
    !subject_name.trim()
  ) {
    return res.status(400).json({
      message: "Subject code and subject name are required.",
    });
  }

  const sql = `
    INSERT INTO subjects (subject_code, subject_name, description)
    VALUES (?, ?, ?)
  `;

  db.query(
    sql,
    [
      subject_code.trim(),
      subject_name.trim(),
      description ? description.trim() : null,
    ],
    (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({
            message: "This subject code already exists.",
          });
        }

        console.error("Error creating subject:", err);

        return res.status(500).json({
          message: "Failed to create subject.",
        });
      }

      res.status(201).json({
        message: "Subject created successfully.",
        subject_id: result.insertId,
      });
    },
  );
});
// PUT: Update an existing subject
app.put("/subjects/:id", requireAdmin, (req, res) => {
  const subjectId = req.params.id;
  const { subject_code, subject_name, description } = req.body;

  if (
    !subject_code ||
    !subject_code.trim() ||
    !subject_name ||
    !subject_name.trim()
  ) {
    return res.status(400).json({
      message: "Subject code and subject name are required.",
    });
  }

  const sql = `
    UPDATE subjects
    SET subject_code = ?,
        subject_name = ?,
        description = ?
    WHERE subject_id = ?
  `;

  db.query(
    sql,
    [
      subject_code.trim(),
      subject_name.trim(),
      description ? description.trim() : null,
      subjectId,
    ],
    (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({
            message: "This subject code already exists.",
          });
        }

        console.error("Error updating subject:", err);

        return res.status(500).json({
          message: "Failed to update subject.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Subject not found.",
        });
      }

      res.json({
        message: "Subject updated successfully.",
      });
    },
  );
});
// DELETE: Remove an existing subject
app.delete("/subjects/:id", requireAdmin, (req, res) => {
  const subjectId = req.params.id;

  const sql = `
    DELETE FROM subjects
    WHERE subject_id = ?
  `;

  db.query(sql, [subjectId], (err, result) => {
    if (err) {
      if (err.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(409).json({
          message:
            "Cannot delete this subject because it is assigned to one or more grades.",
        });
      }

      console.error("Error deleting subject:", err);

      return res.status(500).json({
        message: "Failed to delete subject.",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Subject not found.",
      });
    }

    res.json({
      message: "Subject deleted successfully.",
    });
  });
});
// GET: Load subjects assigned to a specific grade
app.get("/grades/:gradeId/subjects", requireAdmin, (req, res) => {
  const gradeId = req.params.gradeId;

  const sql = `
    SELECT
      grade_subjects.id,
      grade_subjects.grade_id,
      grade_subjects.subject_id,
      subjects.subject_code,
      subjects.subject_name,
      subjects.description,
      grades.grade_number
    FROM grade_subjects
    JOIN subjects
      ON grade_subjects.subject_id = subjects.subject_id
    JOIN grades
      ON grade_subjects.grade_id = grades.id
    WHERE grade_subjects.grade_id = ?
    ORDER BY subjects.subject_name ASC
  `;

  db.query(sql, [gradeId], (err, results) => {
    if (err) {
      console.error("Error loading grade subjects:", err);

      return res.status(500).json({
        message: "Failed to load subjects for this grade.",
      });
    }

    res.json(results);
  });
});
// POST: Assign a subject to a grade
app.post("/grade-subjects", requireAdmin, (req, res) => {
  const { grade_id, subject_id } = req.body;

  if (!grade_id || !subject_id) {
    return res.status(400).json({
      message: "Grade and subject are required.",
    });
  }

  const sql = `
    INSERT INTO grade_subjects (grade_id, subject_id)
    VALUES (?, ?)
  `;

  db.query(sql, [grade_id, subject_id], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message: "This subject is already assigned to this grade.",
        });
      }

      if (err.code === "ER_NO_REFERENCED_ROW_2") {
        return res.status(400).json({
          message: "The selected grade or subject does not exist.",
        });
      }

      console.error("Error assigning subject:", err);

      return res.status(500).json({
        message: "Failed to assign subject.",
      });
    }

    res.status(201).json({
      message: "Subject assigned to grade successfully.",
      assignment_id: result.insertId,
    });
  });
});
// GET: Load all registered teachers
app.get("/teachers", requireAdmin, (req, res) => {
  const sql = `
        SELECT
            teacher_id,
            employee_number,
            first_name,
            middle_name,
            last_name,
            gender,
            date_of_birth,
            email,
            phone,
            address,
            photo,
            hire_date,
            employment_status,
            created_at
        FROM teachers
        ORDER BY teacher_id DESC
    `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error loading teachers:", err);

      return res.status(500).json({
        message: "Failed to load teachers.",
      });
    }

    res.json(results);
  });
});
// POST: Register a new teacher
app.post("/teachers", requireAdmin, (req, res) => {
  const {
    employee_number,
    first_name,
    middle_name,
    last_name,
    gender,
    date_of_birth,
    email,
    phone,
    address,
    hire_date,
    employment_status,
  } = req.body;
  // Validate required Ethiopian teacher phone number
  const submittedPhone =
    typeof phone === "string" ? phone.replace(/[\s-]/g, "") : "";

  const validLocalPhone = /^0[79]\d{8}$/;
  const validInternationalPhone = /^\+251[79]\d{8}$/;

  let normalizedPhone = "";

  if (validLocalPhone.test(submittedPhone)) {
    normalizedPhone = "+251" + submittedPhone.substring(1);
  } else if (validInternationalPhone.test(submittedPhone)) {
    normalizedPhone = submittedPhone;
  } else {
    return res.status(400).json({
      message:
        "A valid Ethiopian mobile number is required (09XXXXXXXX, 07XXXXXXXX, +2519XXXXXXXX, or +2517XXXXXXXX).",
    });
  }

  // Validate required fields
  if (
    !employee_number ||
    !employee_number.trim() ||
    !first_name ||
    !first_name.trim() ||
    !last_name ||
    !last_name.trim() ||
    !gender
  ) {
    return res.status(400).json({
      message:
        "Employee number, first name, last name, and gender are required.",
    });
  }
  const allowedStatuses = ["Active", "Inactive", "Resigned"];

  if (!allowedStatuses.includes(employment_status)) {
    return res.status(400).json({
      message: "Invalid employment status.",
    });
  }

  const sql = `
        INSERT INTO teachers (
            employee_number,
            first_name,
            middle_name,
            last_name,
            gender,
            date_of_birth,
            email,
            phone,
            address,
         hire_date,
employment_status
        )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

  db.query(
    sql,
    [
      employee_number.trim(),
      first_name.trim(),
      middle_name ? middle_name.trim() : null,
      last_name.trim(),
      gender,
      date_of_birth || null,
      email || null,
      normalizedPhone,
      address || null,
      hire_date || null,
      employment_status,
    ],
    (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({
            message: "This employee number or email already exists.",
          });
        }

        console.error("Error registering teacher:", err);

        return res.status(500).json({
          message: "Failed to register teacher.",
        });
      }

      res.status(201).json({
        message: "Teacher registered successfully!",
        teacher_id: result.insertId,
      });
    },
  );
});
// PUT: Update teacher information
app.put("/teachers/:id", requireAdmin, (req, res) => {
  const teacherId = req.params.id;

  const {
    employee_number,
    first_name,
    middle_name,
    last_name,
    gender,
    date_of_birth,
    email,
    phone,
    address,
    hire_date,
    employment_status,
  } = req.body;

  if (
    !employee_number ||
    !employee_number.trim() ||
    !first_name ||
    !first_name.trim() ||
    !last_name ||
    !last_name.trim() ||
    !gender
  ) {
    return res.status(400).json({
      message:
        "Employee number, first name, last name, and gender are required.",
    });
  }

  const sql = `
        UPDATE teachers
        SET
            employee_number = ?,
            first_name = ?,
            middle_name = ?,
            last_name = ?,
            gender = ?,
            date_of_birth = ?,
            email = ?,
            phone = ?,
            address = ?,
            hire_date = ?,
            employment_status = ?
        WHERE teacher_id = ?
    `;

  db.query(
    sql,
    [
      employee_number.trim(),
      first_name.trim(),
      middle_name ? middle_name.trim() : null,
      last_name.trim(),
      gender,
      date_of_birth || null,
      email || null,
      phone || null,
      address || null,
      hire_date || null,
      employment_status || "Active",
      teacherId,
    ],
    (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({
            message: "This employee number or email already exists.",
          });
        }

        console.error("Error updating teacher:", err);

        return res.status(500).json({
          message: "Failed to update teacher.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Teacher not found.",
        });
      }

      res.json({
        message: "Teacher information updated successfully!",
      });
    },
  );
});
// POST: Admin resets teacher password
app.post("/teachers/:id/reset-password", requireAdmin, async (req, res) => {
  const teacherId = req.params.id;

  try {
    const temporaryPassword = crypto.randomBytes(12).toString("hex") + "T!";

    const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

    const sql = `
      UPDATE teacher_accounts
      SET password = ?,
          must_change_password = 1
      WHERE teacher_id = ?
    `;

    db.query(sql, [hashedPassword, teacherId], (err, result) => {
      if (err) {
        console.error("Teacher password reset error:", err);
        return res.status(500).json({
          message: "Unable to reset teacher password.",
        });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "No teacher account found.",
        });
      }

      res.json({
        message: "Teacher password reset successfully!",
        temporary_password: temporaryPassword,
      });
    });
  } catch (error) {
    console.error("Password reset error:", error);

    res.status(500).json({
      message: "Unable to reset password.",
    });
  }
});
// DELETE: Remove a teacher
app.delete("/teachers/:id", requireAdmin, (req, res) => {
  const teacherId = req.params.id;

  const sql = `
        DELETE FROM teachers
        WHERE teacher_id = ?
    `;

  db.query(sql, [teacherId], (err, result) => {
    if (err) {
      if (err.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(409).json({
          message:
            "Cannot delete this teacher because they are assigned to classes or have related records.",
        });
      }

      console.error("Error deleting teacher:", err);

      return res.status(500).json({
        message: "Failed to delete teacher.",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Teacher not found.",
      });
    }

    res.json({
      message: "Teacher deleted successfully!",
    });
  });
});
// Automatically create or update a teacher login account
app.post("/teacher-accounts", requireAdmin, async (req, res) => {
  const { teacher_id } = req.body;

  if (!teacher_id) {
    return res.status(400).json({
      message: "Please select a teacher.",
    });
  }

  // Find the teacher's employee number
  const teacherSql = `
        SELECT employee_number
        FROM teachers
        WHERE teacher_id = ?
    `;

  db.query(teacherSql, [teacher_id], async (err, teachers) => {
    if (err) {
      console.error("Teacher lookup error:", err);

      return res.status(500).json({
        message: "Unable to find teacher.",
      });
    }

    if (teachers.length === 0) {
      return res.status(404).json({
        message: "Teacher not found.",
      });
    }

    try {
      // Generate username automatically
      const username = `HSRP-${teachers[0].employee_number}`;

      // Generate a secure temporary password
      const temporaryPassword = crypto.randomBytes(8).toString("hex");

      // Hash the temporary password
      const hashedPassword = await bcrypt.hash(temporaryPassword, 10);

      // Check whether this teacher already has an account
      const checkSql = `
                SELECT account_id
                FROM teacher_accounts
                WHERE teacher_id = ?
            `;

      db.query(checkSql, [teacher_id], (err, accounts) => {
        if (err) {
          console.error("Account lookup error:", err);

          return res.status(500).json({
            message: "Unable to check teacher account.",
          });
        }

        let sql;
        let values;

        if (accounts.length > 0) {
          // Update existing account
          sql = `
                        UPDATE teacher_accounts
                        SET username = ?,
                            password = ?,
                            must_change_password = 1,
                            account_status = 'Active'
                        WHERE teacher_id = ?
                    `;

          values = [username, hashedPassword, teacher_id];
        } else {
          // Create new account
          sql = `
                        INSERT INTO teacher_accounts
                        (
                            teacher_id,
                            username,
                            password,
                            must_change_password
                        )
                        VALUES (?, ?, ?, 1)
                    `;

          values = [teacher_id, username, hashedPassword];
        }

        db.query(sql, values, (err, result) => {
          if (err) {
            if (err.code === "ER_DUP_ENTRY") {
              return res.status(409).json({
                message: "This username is already being used.",
              });
            }

            console.error("Teacher account error:", err);

            return res.status(500).json({
              message: "Failed to create teacher account.",
            });
          }

          res.status(201).json({
            message: "Teacher account created successfully!",
            username: username,
            temporary_password: temporaryPassword,
            must_change_password: true,
          });
        });
      });
    } catch (error) {
      console.error("Teacher account creation error:", error);

      res.status(500).json({
        message: "Unable to generate teacher account.",
      });
    }
  });
});
// Get logged-in teacher dashboard information
app.get("/teacher/dashboard-data", requireTeacher, (req, res) => {
  // First, check whether the teacher has changed the temporary password
  const accountSql = `
        SELECT must_change_password
        FROM teacher_accounts
        WHERE teacher_id = ?
    `;

  db.query(accountSql, [req.session.teacherId], (err, accounts) => {
    if (err) {
      console.error("Teacher account error:", err);

      return res.status(500).json({
        message: "Unable to retrieve teacher account.",
      });
    }

    if (accounts.length === 0) {
      return res.status(404).json({
        message: "Teacher account not found.",
      });
    }

    if (accounts[0].must_change_password === 1) {
      return res.status(403).json({
        message: "Please change your temporary password first.",
      });
    }

    // Retrieve teacher information
    const teacherSql = `
            SELECT
                teacher_id,
                employee_number,
                first_name,
                middle_name,
                last_name,
                email,
                phone
            FROM teachers
            WHERE teacher_id = ?
        `;

    db.query(teacherSql, [req.session.teacherId], (err, teachers) => {
      if (err) {
        console.error("Teacher information error:", err);

        return res.status(500).json({
          message: "Unable to retrieve teacher information.",
        });
      }

      if (teachers.length === 0) {
        return res.status(404).json({
          message: "Teacher information not found.",
        });
      }

      // Retrieve assigned classes and subjects
      const assignmentSql = `
                SELECT
                teacher_assignments.id AS assignment_id,
                    grades.grade_number,
                     grades.grade_number,
                    sections.section_name,
                    subjects.subject_name,
                    subjects.subject_code,
                    semesters.semester_name,
                    academic_years.year_name
                FROM teacher_assignments
                JOIN grade_subjects
                    ON teacher_assignments.grade_subject_id = grade_subjects.id
                JOIN grades
                    ON grade_subjects.grade_id = grades.id
                JOIN subjects
                    ON grade_subjects.subject_id = subjects.subject_id
                JOIN sections
                    ON teacher_assignments.section_id = sections.id
                JOIN semesters
                    ON teacher_assignments.semester_id = semesters.id
                JOIN academic_years
                    ON semesters.academic_year_id = academic_years.id
                WHERE teacher_assignments.teacher_id = ?
                ORDER BY grades.grade_number, sections.section_name
            `;

      db.query(assignmentSql, [req.session.teacherId], (err, assignments) => {
        if (err) {
          console.error("Teacher assignments error:", err);

          return res.status(500).json({
            message: "Unable to retrieve assigned classes.",
          });
        }

        res.json({
          teacher: teachers[0],
          assignments: assignments,
        });
      });
    });
  });
});
// Get students for a teacher's assigned class and subject
app.get(
  "/teacher/assignments/:assignmentId/students",
  requireTeacher,
  (req, res) => {
    const assignmentId = Number(req.params.assignmentId);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({ message: "Invalid assignment ID." });
    }

    const sql = `
    SELECT
      student_academic_history.id AS student_academic_history_id,
      students.id AS student_id,
      students.student_number,
      students.first_name,
      students.middle_name,
      students.last_name
    FROM teacher_assignments
    JOIN grade_subjects
      ON teacher_assignments.grade_subject_id = grade_subjects.id
    JOIN semesters
      ON teacher_assignments.semester_id = semesters.id
    JOIN student_academic_history
      ON student_academic_history.grade_id = grade_subjects.grade_id
      AND student_academic_history.section_id = teacher_assignments.section_id
      AND student_academic_history.academic_year_id = semesters.academic_year_id
    JOIN students
      ON student_academic_history.student_id = students.id
    WHERE teacher_assignments.id = ?
      AND teacher_assignments.teacher_id = ?
      AND student_academic_history.enrollment_status = 'Enrolled'
    ORDER BY students.first_name, students.last_name
  `;

    db.query(sql, [assignmentId, req.session.teacherId], (err, results) => {
      if (err) {
        console.error("Error loading assigned students:", err);
        return res.status(500).json({
          message: "Failed to load students.",
        });
      }

      res.json(results);
    });
  },
);
// Get assessment components for a teacher's assignment
app.get(
  "/teacher/assignments/:assignmentId/assessment-components",
  requireTeacher,
  (req, res) => {
    const assignmentId = Number(req.params.assignmentId);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({ message: "Invalid assignment ID." });
    }

    const sql = `
      SELECT
        assessment_components.id,
        assessment_components.component_name,
        assessment_components.weight_percentage
      FROM teacher_assignments
      JOIN assessment_components
        ON teacher_assignments.grade_subject_id =
           assessment_components.grade_subject_id
        AND teacher_assignments.semester_id =
            assessment_components.semester_id
      WHERE teacher_assignments.id = ?
        AND teacher_assignments.teacher_id = ?
      ORDER BY assessment_components.id ASC
    `;

    db.query(sql, [assignmentId, req.session.teacherId], (err, results) => {
      if (err) {
        console.error("Error loading assessment components:", err);
        return res.status(500).json({
          message: "Failed to load assessment components.",
        });
      }

      res.json(results);
    });
  },
);
// Save marks entered by a teacher
app.post(
  "/teacher/assignments/:assignmentId/marks",
  requireTeacher,
  (req, res) => {
    const assignmentId = Number(req.params.assignmentId);
    const marks = req.body.marks;

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({ message: "Invalid assignment ID." });
    }

    if (!Array.isArray(marks) || marks.length === 0) {
      return res.status(400).json({ message: "No marks provided." });
    }

    // Check that the assignment belongs to this teacher
    const assignmentSql = `
      SELECT
        teacher_assignments.id,
        teacher_assignments.grade_subject_id,
        teacher_assignments.section_id,
        semesters.academic_year_id
      FROM teacher_assignments
      JOIN semesters
        ON teacher_assignments.semester_id = semesters.id
      WHERE teacher_assignments.id = ?
        AND teacher_assignments.teacher_id = ?
    `;

    db.query(
      assignmentSql,
      [assignmentId, req.session.teacherId],
      (err, assignments) => {
        if (err) {
          console.error("Assignment validation error:", err);
          return res.status(500).json({
            message: "Failed to validate assignment.",
          });
        }

        if (assignments.length === 0) {
          return res.status(403).json({
            message:
              "You are not authorized to save marks for this assignment.",
          });
        }

        const assignment = assignments[0];

        // Load valid assessment components
        const componentSql = `
          SELECT id, weight_percentage
          FROM assessment_components
          WHERE grade_subject_id = ?
            AND semester_id = (
              SELECT semester_id
              FROM teacher_assignments
              WHERE id = ?
            )
        `;

        db.query(
          componentSql,
          [assignment.grade_subject_id, assignmentId],
          (componentErr, components) => {
            if (componentErr) {
              console.error("Component validation error:", componentErr);
              return res.status(500).json({
                message: "Failed to validate assessments.",
              });
            }

            const componentMap = new Map(
              components.map((component) => [
                Number(component.id),
                Number(component.weight_percentage),
              ]),
            );

            const seenMarks = new Set();

            // Validate all submitted marks before saving
            for (const mark of marks) {
              const historyId = Number(mark.student_academic_history_id);
              const componentId = Number(mark.assessment_component_id);
              const score = mark.marks_obtained;

              if (
                !Number.isInteger(historyId) ||
                historyId <= 0 ||
                !Number.isInteger(componentId) ||
                !componentMap.has(componentId) ||
                score === null ||
                score === undefined ||
                String(score).trim() === "" ||
                !Number.isFinite(Number(score))
              ) {
                return res.status(400).json({
                  message: "Invalid student or assessment marks.",
                });
              }

              const numericScore = Number(score);
              const maximum = componentMap.get(componentId);

              if (numericScore < 0 || numericScore > maximum) {
                return res.status(400).json({
                  message: `Marks must be between 0 and ${maximum}.`,
                });
              }

              const uniqueKey = `${historyId}-${componentId}`;

              if (seenMarks.has(uniqueKey)) {
                return res.status(400).json({
                  message: "Duplicate marks were submitted.",
                });
              }

              seenMarks.add(uniqueKey);
            }

            // Verify that every student belongs to this assigned class
            const historyIds = [
              ...new Set(
                marks.map((mark) => Number(mark.student_academic_history_id)),
              ),
            ];

            const placeholders = historyIds.map(() => "?").join(",");

            const historySql = `
              SELECT id
              FROM student_academic_history
              WHERE id IN (${placeholders})
                AND grade_id = (
                  SELECT grade_id
                  FROM grade_subjects
                  WHERE id = ?
                )
                AND section_id = ?
                AND academic_year_id = ?
                AND enrollment_status = 'Enrolled'
            `;

            db.query(
              historySql,
              [
                ...historyIds,
                assignment.grade_subject_id,
                assignment.section_id,
                assignment.academic_year_id,
              ],
              (historyErr, histories) => {
                if (historyErr) {
                  console.error("Student validation error:", historyErr);
                  return res.status(500).json({
                    message: "Failed to validate students.",
                  });
                }

                if (histories.length !== historyIds.length) {
                  return res.status(400).json({
                    message:
                      "One or more students do not belong to this assignment.",
                  });
                }

                // Insert new marks or update existing marks
                const values = marks.map((mark) => [
                  Number(mark.student_academic_history_id),
                  assignmentId,
                  Number(mark.assessment_component_id),
                  Number(mark.marks_obtained),
                  req.session.teacherId,
                ]);

                const insertSql = `
                  INSERT INTO student_marks (
                    student_academic_history_id,
                    teacher_assignment_id,
                    assessment_component_id,
                    marks_obtained,
                    entered_by_teacher_id
                  )
                  VALUES ?
                  ON DUPLICATE KEY UPDATE
                    marks_obtained = VALUES(marks_obtained),
                    entered_by_teacher_id = VALUES(entered_by_teacher_id)
                `;

                db.query(insertSql, [values], (saveErr) => {
                  if (saveErr) {
                    console.error("Marks saving error:", saveErr);
                    return res.status(500).json({
                      message: "Failed to save marks.",
                    });
                  }

                  res.json({
                    message: "Marks saved successfully.",
                  });
                });
              },
            );
          },
        );
      },
    );
  },
);
// Get previously saved marks for a teacher's assignment
app.get(
  "/teacher/assignments/:assignmentId/marks",
  requireTeacher,
  (req, res) => {
    const assignmentId = Number(req.params.assignmentId);

    if (!Number.isInteger(assignmentId) || assignmentId <= 0) {
      return res.status(400).json({
        message: "Invalid assignment ID.",
      });
    }

    const sql = `
      SELECT
        student_marks.student_academic_history_id,
        student_marks.assessment_component_id,
        student_marks.marks_obtained
      FROM student_marks
      JOIN teacher_assignments
        ON student_marks.teacher_assignment_id =
           teacher_assignments.id
      WHERE teacher_assignments.id = ?
        AND teacher_assignments.teacher_id = ?
    `;

    db.query(sql, [assignmentId, req.session.teacherId], (err, results) => {
      if (err) {
        console.error("Error loading saved marks:", err);

        return res.status(500).json({
          message: "Failed to load saved marks.",
        });
      }

      res.json(results);
    });
  },
);
// =====================================
// STUDENT DASHBOARD INFORMATION
// =====================================

app.get("/student/dashboard-data", requireStudent, (req, res) => {
  // Check whether the student has changed the temporary password
  const accountSql = `
        SELECT must_change_password
        FROM student_accounts
        WHERE student_id = ?
    `;

  db.query(accountSql, [req.session.studentId], (err, accounts) => {
    if (err) {
      console.error("Student account error:", err);

      return res.status(500).json({
        message: "Unable to retrieve student account.",
      });
    }

    if (accounts.length === 0) {
      return res.status(404).json({
        message: "Student account not found.",
      });
    }

    if (accounts[0].must_change_password === 1) {
      return res.status(403).json({
        message: "Please change your temporary password first.",
      });
    }

    // Retrieve student personal and current academic information
    const studentSql = `
            SELECT
                s.id,
                g.id AS grade_id,
                s.student_number,
                s.first_name,
                s.middle_name,
                s.last_name,
                s.gender,
                s.date_of_birth,
                s.email,
                s.phone,
                s.address,
                s.photo,
                s.enrollment_date,
                s.student_status,
                g.grade_number,
                sec.section_name
            FROM students s
            JOIN grades g
                ON s.grade_id = g.id
            LEFT JOIN sections sec
                ON s.section_id = sec.id
            WHERE s.id = ?
        `;

    db.query(studentSql, [req.session.studentId], (err, students) => {
      if (err) {
        console.error("Student information error:", err);

        return res.status(500).json({
          message: "Unable to retrieve student information.",
        });
      }

      if (students.length === 0) {
        return res.status(404).json({
          message: "Student information not found.",
        });
      }

      // Retrieve student's academic history
      const historySql = `
                SELECT
                    academic_years.year_name,
                    grades.grade_number,
                    sections.section_name,
                    student_academic_history.enrollment_status
                FROM student_academic_history
                JOIN academic_years
                    ON student_academic_history.academic_year_id = academic_years.id
                JOIN grades
                    ON student_academic_history.grade_id = grades.id
                LEFT JOIN sections
                    ON student_academic_history.section_id = sections.id
                WHERE student_academic_history.student_id = ?
                ORDER BY academic_years.year_name DESC
            `;

      db.query(historySql, [req.session.studentId], (err, history) => {
        if (err) {
          console.error("Student academic history error:", err);

          return res.status(500).json({
            message: "Unable to retrieve academic history.",
          });
        }

        // Retrieve subjects assigned to the student's grade
        const subjectsSql = `
    SELECT
        subjects.subject_id,
        subjects.subject_code,
        subjects.subject_name,
        subjects.description
    FROM grade_subjects
    JOIN subjects
        ON grade_subjects.subject_id = subjects.subject_id
    WHERE grade_subjects.grade_id = ?
    ORDER BY subjects.subject_name ASC
`;

        db.query(subjectsSql, [students[0].grade_id], (err, subjects) => {
          if (err) {
            console.error("Student subjects error:", err);

            return res.status(500).json({
              message: "Unable to retrieve student subjects.",
            });
          }

          res.json({
            student: students[0],
            academicHistory: history,
            subjects: subjects,
          });
        });
      });
    });
  });
});
// =====================================
// STUDENT ACADEMIC RESULTS
// =====================================

app.get("/student/results", requireStudent, (req, res) => {
  const sql = `
    SELECT
      academic_years.year_name,
      semesters.semester_name,
      subjects.subject_code,
      subjects.subject_name,
      assessment_components.id AS component_id,
      assessment_components.component_name,
      assessment_components.weight_percentage,
      student_marks.marks_obtained
    FROM student_marks
    JOIN student_academic_history
      ON student_marks.student_academic_history_id =
         student_academic_history.id
    JOIN teacher_assignments
      ON student_marks.teacher_assignment_id =
         teacher_assignments.id
    JOIN assessment_components
      ON student_marks.assessment_component_id =
         assessment_components.id
    JOIN semesters
      ON teacher_assignments.semester_id = semesters.id
    JOIN academic_years
      ON semesters.academic_year_id = academic_years.id
    JOIN grade_subjects
      ON teacher_assignments.grade_subject_id = grade_subjects.id
    JOIN subjects
      ON grade_subjects.subject_id = subjects.subject_id
    WHERE student_academic_history.student_id = ?
    ORDER BY
      academic_years.year_name DESC,
      semesters.id ASC,
      subjects.subject_name ASC,
      assessment_components.id ASC
  `;

  db.query(sql, [req.session.studentId], (err, results) => {
    if (err) {
      console.error("Student results error:", err);

      return res.status(500).json({
        message: "Unable to retrieve student results.",
      });
    }

    res.json(results);
  });
});
// =====================================
// STUDENT PRIVATE ACADEMIC SUMMARY
// =====================================

app.get("/student/results-summary", requireStudent, async (req, res) => {
  try {
    const studentId = req.session.studentId;

    // Get all academic history records for this student
    const studentHistory = await queryDatabase(
      `SELECT
         h.id AS history_id,
         h.academic_year_id,
         h.grade_id,
         h.section_id,
         ay.year_name,
         g.grade_number,
         sec.section_name
       FROM student_academic_history h
       JOIN academic_years ay ON ay.id = h.academic_year_id
       JOIN grades g ON g.id = h.grade_id
       LEFT JOIN sections sec ON sec.id = h.section_id
       WHERE h.student_id = ?
       ORDER BY ay.year_name DESC`,
      [studentId],
    );

    const summaries = [];

    // Calculate results for each academic year
    for (const history of studentHistory) {
      const semesters = await queryDatabase(
        `SELECT id, semester_name
         FROM semesters
         WHERE academic_year_id = ?`,
        [history.academic_year_id],
      );

      const firstSemester = semesters.find(
        (s) => s.semester_name === "First Semester",
      );

      const secondSemester = semesters.find(
        (s) => s.semester_name === "Second Semester",
      );

      if (!firstSemester || !secondSemester || semesters.length !== 2) {
        continue;
      }

      const subjects = await queryDatabase(
        `SELECT id
         FROM grade_subjects
         WHERE grade_id = ?`,
        [history.grade_id],
      );

      if (subjects.length === 0) continue;

      // Get students in the same grade and section
      const classmates = await queryDatabase(
        `SELECT
           h.id AS history_id,
           h.student_id,
           s.student_number
         FROM student_academic_history h
         JOIN students s ON s.id = h.student_id
         WHERE h.academic_year_id = ?
           AND h.grade_id = ?
           AND h.section_id = ?
           AND s.student_status = 'Active'`,
        [history.academic_year_id, history.grade_id, history.section_id],
      );

      const completedResults = [];

      // Calculate each student's results privately on the server
      for (const classmate of classmates) {
        let semesterTotals = [];
        let complete = true;

        for (const semester of [firstSemester, secondSemester]) {
          let semesterTotal = 0;

          for (const subject of subjects) {
            const components = await queryDatabase(
              `SELECT id, weight_percentage
               FROM assessment_components
               WHERE grade_subject_id = ?
                 AND semester_id = ?`,
              [subject.id, semester.id],
            );

            const weightTotal = components.reduce(
              (sum, component) => sum + Number(component.weight_percentage),
              0,
            );

            if (
              components.length !== 3 ||
              Math.abs(weightTotal - 100) > 0.001
            ) {
              complete = false;
              break;
            }

            const assignments = await queryDatabase(
              `SELECT id
               FROM teacher_assignments
               WHERE grade_subject_id = ?
                 AND section_id = ?
                 AND semester_id = ?`,
              [subject.id, history.section_id, semester.id],
            );

            if (assignments.length !== 1) {
              complete = false;
              break;
            }

            const marks = await queryDatabase(
              `SELECT
                 ac.weight_percentage,
                 sm.marks_obtained
               FROM assessment_components ac
               LEFT JOIN student_marks sm
                 ON sm.assessment_component_id = ac.id
                 AND sm.teacher_assignment_id = ?
                 AND sm.student_academic_history_id = ?
               WHERE ac.grade_subject_id = ?
                 AND ac.semester_id = ?`,
              [
                assignments[0].id,
                classmate.history_id,
                subject.id,
                semester.id,
              ],
            );

            if (
              marks.length !== components.length ||
              marks.some((mark) => mark.marks_obtained === null) ||
              marks.some(
                (mark) =>
                  Number(mark.marks_obtained) < 0 ||
                  Number(mark.marks_obtained) > Number(mark.weight_percentage),
              )
            ) {
              complete = false;
              break;
            }

            const subjectTotal = marks.reduce(
              (sum, mark) => sum + Number(mark.marks_obtained),
              0,
            );

            semesterTotal += subjectTotal;
          }

          if (!complete) break;

          semesterTotals.push(semesterTotal);
        }

        if (complete && semesterTotals.length === 2) {
          const annualAverage =
            (semesterTotals[0] + semesterTotals[1]) / (2 * subjects.length);

          completedResults.push({
            history_id: classmate.history_id,
            student_id: classmate.student_id,
            first_semester_total: semesterTotals[0],
            second_semester_total: semesterTotals[1],
            annual_average: Number(annualAverage.toFixed(2)),
          });
        }
      }

      // Sort by annual average, highest first
      completedResults.sort((a, b) => b.annual_average - a.annual_average);

      // Calculate competition ranking: 1, 2, 2, 4
      let previousAverage = null;
      let currentRank = 0;

      completedResults.forEach((student, index) => {
        if (student.annual_average !== previousAverage) {
          currentRank = index + 1;
          previousAverage = student.annual_average;
        }

        student.rank = currentRank;
      });

      // Return only the logged-in student's own information
      const ownResult = completedResults.find(
        (student) => Number(student.student_id) === Number(studentId),
      );

      if (ownResult) {
        summaries.push({
          year_name: history.year_name,
          grade_number: history.grade_number,
          section_name: history.section_name,
          first_semester_total: Number(
            ownResult.first_semester_total.toFixed(2),
          ),
          second_semester_total: Number(
            ownResult.second_semester_total.toFixed(2),
          ),
          annual_average: ownResult.annual_average,
          rank: ownResult.rank,
          class_size: completedResults.length,
          total_subjects: subjects.length,
        });
      } else {
        summaries.push({
          year_name: history.year_name,
          grade_number: history.grade_number,
          section_name: history.section_name,
          rank: null,
          class_size: completedResults.length,
          total_subjects: subjects.length,
          status: "Pending",
        });
      }
    }

    res.json(summaries);
  } catch (error) {
    console.error("Student summary error:", error);

    res.status(500).json({
      message: "Unable to calculate academic summary.",
    });
  }
});
// Teacher Logout
app.post("/teacher/logout", requireTeacher, (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Teacher logout error:", err);

      return res.status(500).json({
        message: "Unable to log out.",
      });
    }

    res.clearCookie("connect.sid");

    res.json({
      message: "Teacher logged out successfully.",
    });
  });
});
// =====================================
// STUDENT LOGOUT
// =====================================

app.post("/student/logout", requireStudent, (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Student logout error:", err);

      return res.status(500).json({
        message: "Unable to log out.",
      });
    }

    res.clearCookie("connect.sid");

    res.json({
      message: "Student logged out successfully.",
    });
  });
});
// Get all academic years
app.get("/academic-years", requireAdmin, (req, res) => {
  const sql = `
        SELECT id, year_name, is_current
        FROM academic_years
        ORDER BY year_name DESC
    `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Academic years error:", err);

      return res.status(500).json({
        message: "Unable to load academic years.",
      });
    }

    res.json(results);
  });
});
// Get semesters for a selected academic year
app.get("/academic-years/:yearId/semesters", requireAdmin, (req, res) => {
  const yearId = req.params.yearId;

  const sql = `
        SELECT id, semester_name
        FROM semesters
        WHERE academic_year_id = ?
        ORDER BY id ASC
    `;

  db.query(sql, [yearId], (err, results) => {
    if (err) {
      console.error("Semester loading error:", err);

      return res.status(500).json({
        message: "Unable to load semesters.",
      });
    }

    res.json(results);
  });
});
// Assign a teacher to a subject, grade, section, and semester
app.post("/teacher-assignments", requireAdmin, (req, res) => {
  const { teacher_id, grade_subject_id, section_id, semester_id } = req.body;

  // Validate required information
  if (!teacher_id || !grade_subject_id || !section_id || !semester_id) {
    return res.status(400).json({
      message: "Please complete all assignment fields.",
    });
  }

  // Save assignment only if the subject and section belong to the same grade
  const sql = `
        INSERT INTO teacher_assignments
        (
            teacher_id,
            grade_subject_id,
            section_id,
            semester_id
        )
        SELECT
            ?,
            grade_subjects.id,
            ?,
            ?
        FROM grade_subjects
        JOIN sections
            ON sections.grade_id = grade_subjects.grade_id
        WHERE grade_subjects.id = ?
          AND sections.id = ?
    `;

  const values = [
    teacher_id,
    section_id,
    semester_id,
    grade_subject_id,
    section_id,
  ];

  db.query(sql, values, (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message:
            "This subject is already assigned to a teacher for this class and semester.",
        });
      }

      console.error("Teacher assignment error:", err);

      return res.status(500).json({
        message: "Unable to assign teacher.",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(400).json({
        message:
          "The selected subject and section do not belong to the same grade.",
      });
    }

    res.status(201).json({
      message: "Teacher assigned successfully!",
    });
  });
});
// GET: Load all teacher assignments
app.get("/teacher-assignments", requireAdmin, (req, res) => {
  const sql = `
        SELECT
            teacher_assignments.id,
            teachers.first_name,
            teachers.last_name,
            teachers.employee_number,
            grades.grade_number,
            sections.section_name,
            subjects.subject_name,
            subjects.subject_code,
            semesters.semester_name,
            academic_years.year_name
        FROM teacher_assignments

        JOIN teachers
            ON teacher_assignments.teacher_id = teachers.teacher_id

        JOIN grade_subjects
            ON teacher_assignments.grade_subject_id = grade_subjects.id

        JOIN grades
            ON grade_subjects.grade_id = grades.id

        JOIN subjects
            ON grade_subjects.subject_id = subjects.subject_id

        JOIN sections
            ON teacher_assignments.section_id = sections.id

        JOIN semesters
            ON teacher_assignments.semester_id = semesters.id

        JOIN academic_years
            ON semesters.academic_year_id = academic_years.id

        ORDER BY grades.grade_number, teachers.first_name
    `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Loading teacher assignments error:", err);

      return res.status(500).json({
        message: "Unable to load teacher assignments.",
      });
    }

    res.json(results);
  });
});
// Get saved assessment components
app.get("/assessment-components", requireAdmin, (req, res) => {
  const gradeSubjectId = Number(req.query.grade_subject_id);
  const semesterId = Number(req.query.semester_id);

  if (
    !Number.isInteger(gradeSubjectId) ||
    gradeSubjectId <= 0 ||
    !Number.isInteger(semesterId) ||
    semesterId <= 0
  ) {
    return res.status(400).json({
      message: "Invalid grade subject or semester.",
    });
  }

  const sql = `
    SELECT
      component_name,
      weight_percentage
    FROM assessment_components
    WHERE grade_subject_id = ?
      AND semester_id = ?
    ORDER BY id ASC
  `;

  db.query(sql, [gradeSubjectId, semesterId], (err, results) => {
    if (err) {
      console.error("Assessment loading error:", err);

      return res.status(500).json({
        message: "Failed to load assessment configuration.",
      });
    }

    res.json(results);
  });
});
// POST: Save assessment components and percentage weights
app.post("/assessment-components", requireAdmin, (req, res) => {
  const {
    grade_subject_id,
    semester_id,
    caWeight,
    midtermWeight,
    finalWeight,
  } = req.body;

  // Check required fields
  if (
    !grade_subject_id ||
    !semester_id ||
    caWeight === undefined ||
    midtermWeight === undefined ||
    finalWeight === undefined
  ) {
    return res.status(400).json({
      message: "Please complete all assessment fields.",
    });
  }

  // Convert weights to numbers
  const ca = Number(caWeight);
  const midterm = Number(midtermWeight);
  const finalExam = Number(finalWeight);

  // Validate percentage values
  const weights = [ca, midterm, finalExam];

  if (
    weights.some(
      (weight) => !Number.isFinite(weight) || weight < 0 || weight > 100,
    )
  ) {
    return res.status(400).json({
      message: "Assessment weights must be between 0 and 100.",
    });
  }

  // Check that total weight equals 100%
  const total = ca + midterm + finalExam;

  if (Math.abs(total - 100) > 0.001) {
    return res.status(400).json({
      message: "Total assessment weight must equal exactly 100%.",
    });
  }

  // Save or update assessment components
  const sql = `
        INSERT INTO assessment_components
        (
            grade_subject_id,
            semester_id,
            component_name,
            weight_percentage
        )
        VALUES
        (?, ?, 'Continuous Assessment', ?),
        (?, ?, 'Midterm Examination', ?),
        (?, ?, 'Final Examination', ?)

        ON DUPLICATE KEY UPDATE
        weight_percentage = VALUES(weight_percentage)
    `;

  const values = [
    grade_subject_id,
    semester_id,
    ca,
    grade_subject_id,
    semester_id,
    midterm,
    grade_subject_id,
    semester_id,
    finalExam,
  ];

  db.query(sql, values, (err, result) => {
    if (err) {
      console.error("Assessment saving error:", err);

      return res.status(500).json({
        message: "Failed to save assessment configuration.",
      });
    }

    res.status(200).json({
      message: "Assessment configuration saved successfully!",
    });
  });
});
// =====================================
// CREATE STUDENT LOGIN ACCOUNT
// =====================================

app.post("/student-accounts", requireAdmin, (req, res) => {
  const { student_id } = req.body;

  if (!student_id) {
    return res.status(400).json({
      message: "Please select a student.",
    });
  }

  // Find registered student
  const studentSql = `
        SELECT id, student_number
        FROM students
        WHERE id = ?
    `;

  db.query(studentSql, [student_id], (err, students) => {
    if (err) {
      console.error("Student lookup error:", err);

      return res.status(500).json({
        message: "Failed to find student.",
      });
    }

    if (students.length === 0) {
      return res.status(404).json({
        message: "Student not found.",
      });
    }

    const student = students[0];

    // Check whether the student already has an account
    const checkSql = `
            SELECT account_id
            FROM student_accounts
            WHERE student_id = ?
        `;

    db.query(checkSql, [student.id], (err, accounts) => {
      if (err) {
        console.error("Account lookup error:", err);

        return res.status(500).json({
          message: "Failed to check student account.",
        });
      }

      if (accounts.length > 0) {
        return res.status(409).json({
          message: "This student already has a login account.",
        });
      }

      // Generate username
      const username = student.student_number;

      // Generate temporary password
      const temporaryPassword = crypto.randomBytes(8).toString("hex");

      // Hash password
      bcrypt.hash(temporaryPassword, 10, (hashErr, hashedPassword) => {
        if (hashErr) {
          console.error("Password hashing error:", hashErr);

          return res.status(500).json({
            message: "Failed to secure student password.",
          });
        }

        // Save student account
        const insertSql = `
                    INSERT INTO student_accounts
                    (
                        student_id,
                        username,
                        password,
                        must_change_password,
                        account_status
                    )
                    VALUES (?, ?, ?, 1, 'Active')
                `;

        db.query(
          insertSql,
          [student.id, username, hashedPassword],
          (insertErr) => {
            if (insertErr) {
              console.error("Account creation error:", insertErr);

              return res.status(500).json({
                message: "Student account creation failed.",
              });
            }

            res.status(201).json({
              message: "Student account created successfully!",
              username: username,
              temporary_password: temporaryPassword,
            });
          },
        );
      });
    });
  });
});
// =====================================
// RESET STUDENT PASSWORD
// =====================================

app.post("/student-accounts/reset-password", requireAdmin, (req, res) => {
  const { student_id } = req.body;

  if (!student_id) {
    return res.status(400).json({
      message: "Please select a student.",
    });
  }

  // Find the student's account
  const sql = `
        SELECT account_id
        FROM student_accounts
        WHERE student_id = ?
    `;

  db.query(sql, [student_id], (err, accounts) => {
    if (err) {
      console.error("Student account lookup error:", err);

      return res.status(500).json({
        message: "Unable to find student account.",
      });
    }

    if (accounts.length === 0) {
      return res.status(404).json({
        message: "This student does not have a login account.",
      });
    }

    // Generate a new temporary password
    const temporaryPassword = crypto.randomBytes(8).toString("hex");

    // Hash the password
    bcrypt.hash(temporaryPassword, 10, (hashErr, hashedPassword) => {
      if (hashErr) {
        console.error("Password hashing error:", hashErr);

        return res.status(500).json({
          message: "Unable to secure the new password.",
        });
      }

      // Update the existing account
      const updateSql = `
                UPDATE student_accounts
                SET password = ?,
                    must_change_password = 1
                WHERE student_id = ?
            `;

      db.query(updateSql, [hashedPassword, student_id], (updateErr) => {
        if (updateErr) {
          console.error("Password reset error:", updateErr);

          return res.status(500).json({
            message: "Unable to reset student password.",
          });
        }

        res.json({
          message: "Student password reset successfully!",
          temporary_password: temporaryPassword,
        });
      });
    });
  });
});
// =====================================
// STUDENT PROMOTION - GET ACADEMIC YEARS
// =====================================

app.get("/admin/promotion/academic-years", requireAdmin, (req, res) => {
  const sql = `
    SELECT id, year_name, is_current
    FROM academic_years
    ORDER BY id ASC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error("Error loading academic years:", err);

      return res.status(500).json({
        message: "Failed to load academic years.",
      });
    }

    res.json(results);
  });
});
// =====================================
// STUDENT PROMOTION - GET STUDENTS
// =====================================

app.get(
  "/admin/promotion/students/:academicYearId",
  requireAdmin,
  (req, res) => {
    const academicYearId = Number(req.params.academicYearId);

    if (!Number.isInteger(academicYearId) || academicYearId <= 0) {
      return res.status(400).json({
        message: "Invalid academic year ID.",
      });
    }

    const sql = `
    SELECT
      h.id AS history_id,
      s.id AS student_id,
      s.student_number,
      s.first_name,
      s.middle_name,
      s.last_name,
      g.grade_number,
      sec.id AS section_id,
      sec.section_name,
      h.enrollment_status
    FROM student_academic_history h
    JOIN students s ON h.student_id = s.id
    JOIN grades g ON h.grade_id = g.id
    LEFT JOIN sections sec ON h.section_id = sec.id
    WHERE h.academic_year_id = ?
      AND h.enrollment_status = 'Enrolled'
    ORDER BY g.grade_number, s.student_number
  `;

    db.query(sql, [academicYearId], (err, results) => {
      if (err) {
        console.error("Error loading promotion students:", err);

        return res.status(500).json({
          message: "Failed to load students.",
        });
      }

      res.json(results);
    });
  },
);
// =====================================
// STUDENT PROMOTION - GET SECTIONS BY GRADE
// =====================================

app.get("/admin/promotion/sections/:gradeNumber", requireAdmin, (req, res) => {
  const gradeNumber = Number(req.params.gradeNumber);

  if (!Number.isInteger(gradeNumber) || gradeNumber < 9 || gradeNumber > 12) {
    return res.status(400).json({
      message: "Invalid grade number.",
    });
  }

  const sql = `
    SELECT
      sections.id AS section_id,
      sections.section_name
    FROM sections
    JOIN grades ON sections.grade_id = grades.id
    WHERE grades.grade_number = ?
    ORDER BY sections.section_name
  `;

  db.query(sql, [gradeNumber], (err, results) => {
    if (err) {
      console.error("Error loading grade sections:", err);

      return res.status(500).json({
        message: "Failed to load sections.",
      });
    }

    res.json(results);
  });
});

// =====================================
// STUDENT RANKING - SEMESTER RESULTS
// =====================================

app.get(
  "/admin/rankings/semester/:academicYearId/:semesterId",
  requireAdmin,
  (req, res) => {
    const academicYearId = Number(req.params.academicYearId);
    const semesterId = Number(req.params.semesterId);

    if (
      !Number.isInteger(academicYearId) ||
      academicYearId <= 0 ||
      !Number.isInteger(semesterId) ||
      semesterId <= 0
    ) {
      return res.status(400).json({
        message: "Invalid academic year or semester ID.",
      });
    }

    const sql = `
      SELECT
        h.id AS history_id,
        s.id AS student_id,
        s.student_number,
        s.first_name,
        s.middle_name,
        s.last_name,
        g.grade_number,
        sec.id AS section_id,
        sec.section_name,

        COUNT(DISTINCT gs.id) AS required_subjects,

        COUNT(DISTINCT CASE
          WHEN subject_results.subject_complete = 1
          THEN gs.id
        END) AS completed_subjects,

        CASE
          WHEN COUNT(DISTINCT gs.id) = 0 THEN 'Pending'
          WHEN COUNT(DISTINCT gs.id) =
               COUNT(DISTINCT CASE
                 WHEN subject_results.subject_complete = 1
                 THEN gs.id
               END)
          THEN 'Complete'
          ELSE 'Pending'
        END AS result_status,

        CASE
          WHEN COUNT(DISTINCT gs.id) =
               COUNT(DISTINCT CASE
                 WHEN subject_results.subject_complete = 1
                 THEN gs.id
               END)
               AND COUNT(DISTINCT gs.id) > 0
          THEN ROUND(AVG(subject_results.subject_total), 2)
          ELSE NULL
        END AS semester_average

      FROM student_academic_history h

      JOIN students s
        ON s.id = h.student_id

      JOIN grades g
        ON g.id = h.grade_id

      LEFT JOIN sections sec
        ON sec.id = h.section_id

      JOIN grade_subjects gs
        ON gs.grade_id = h.grade_id

      LEFT JOIN (
        SELECT
          ta.grade_subject_id,
          ta.section_id,
          sm.student_academic_history_id,

          CASE
            WHEN COUNT(DISTINCT ac.id) =
                 COUNT(DISTINCT sm.assessment_component_id)
                 AND COUNT(DISTINCT ac.id) > 0
            THEN 1
            ELSE 0
          END AS subject_complete,

          CASE
            WHEN COUNT(DISTINCT ac.id) =
                 COUNT(DISTINCT sm.assessment_component_id)
                 AND COUNT(DISTINCT ac.id) > 0
            THEN SUM(sm.marks_obtained)
            ELSE NULL
          END AS subject_total

        FROM teacher_assignments ta

        JOIN assessment_components ac
          ON ac.grade_subject_id = ta.grade_subject_id
          AND ac.semester_id = ta.semester_id

        LEFT JOIN student_marks sm
          ON sm.teacher_assignment_id = ta.id
          AND sm.assessment_component_id = ac.id

        WHERE ta.semester_id = ?

        GROUP BY
          ta.grade_subject_id,
          ta.section_id,
          sm.student_academic_history_id

      ) subject_results
        ON subject_results.grade_subject_id = gs.id
        AND subject_results.section_id = h.section_id
        AND subject_results.student_academic_history_id = h.id

      WHERE h.academic_year_id = ?
        AND h.enrollment_status = 'Enrolled'

      GROUP BY
        h.id,
        s.id,
        s.student_number,
        s.first_name,
        s.middle_name,
        s.last_name,
        g.grade_number,
        sec.id,
        sec.section_name

      ORDER BY
        g.grade_number,
        sec.section_name,
        semester_average DESC,
        s.student_number
    `;

    db.query(sql, [semesterId, academicYearId], (err, results) => {
      if (err) {
        console.error("Error calculating semester rankings:", err);

        return res.status(500).json({
          message: "Failed to calculate semester rankings.",
        });
      }

      // Assign ranks separately within each grade and section
      const rankingGroups = {};

      results.forEach((student) => {
        student.rank = null;

        if (student.result_status !== "Complete") {
          return;
        }

        const groupKey = `${student.grade_number}-${student.section_id}`;

        if (!rankingGroups[groupKey]) {
          rankingGroups[groupKey] = {
            position: 0,
            previousAverage: null,
            previousRank: null,
          };
        }

        const group = rankingGroups[groupKey];
        const average = Number(student.semester_average);

        group.position++;

        if (group.previousAverage === average) {
          student.rank = group.previousRank;
        } else {
          student.rank = group.position;
        }

        group.previousAverage = average;
        group.previousRank = student.rank;
      });

      res.json(results);
    });
  },
);
// =====================================
// ANNUAL STUDENT RANKINGS
// =====================================

app.get("/admin/rankings/annual/:academicYearId", requireAdmin, (req, res) => {
  const academicYearId = Number(req.params.academicYearId);

  if (!Number.isInteger(academicYearId) || academicYearId <= 0) {
    return res.status(400).json({
      message: "Invalid academic year ID.",
    });
  }

  // Find the two semesters for the selected academic year
  const semesterSql = `
      SELECT id, semester_name
      FROM semesters
      WHERE academic_year_id = ?
    `;

  db.query(semesterSql, [academicYearId], (err, semesters) => {
    if (err) {
      console.error("Error loading semesters:", err);

      return res.status(500).json({
        message: "Failed to load semesters.",
      });
    }

    const firstSemester = semesters.find(
      (semester) => semester.semester_name === "First Semester",
    );

    const secondSemester = semesters.find(
      (semester) => semester.semester_name === "Second Semester",
    );

    if (!firstSemester || !secondSemester) {
      return res.status(400).json({
        message: "Both semesters must exist for this academic year.",
      });
    }

    const sql = `
        SELECT
          h.id AS history_id,
          s.id AS student_id,
          s.student_number,
          s.first_name,
          s.middle_name,
          s.last_name,
          g.grade_number,
          sec.id AS section_id,
          sec.section_name,

          gs.id AS grade_subject_id,
          sem.id AS semester_id,

          COUNT(DISTINCT ac.id) AS required_components,

          COUNT(DISTINCT
            CASE
              WHEN sm.id IS NOT NULL THEN ac.id
            END
          ) AS completed_components,

          COALESCE(SUM(sm.marks_obtained), 0) AS subject_total,
          COALESCE(SUM(ac.weight_percentage), 0) AS total_weight

        FROM student_academic_history h

        JOIN students s
          ON s.id = h.student_id

        JOIN grades g
          ON g.id = h.grade_id

        LEFT JOIN sections sec
          ON sec.id = h.section_id

        JOIN grade_subjects gs
          ON gs.grade_id = h.grade_id

        CROSS JOIN semesters sem

        LEFT JOIN assessment_components ac
          ON ac.grade_subject_id = gs.id
          AND ac.semester_id = sem.id

        LEFT JOIN teacher_assignments ta
          ON ta.grade_subject_id = gs.id
          AND ta.section_id = h.section_id
          AND ta.semester_id = sem.id

        LEFT JOIN student_marks sm
          ON sm.student_academic_history_id = h.id
          AND sm.teacher_assignment_id = ta.id
          AND sm.assessment_component_id = ac.id

        WHERE h.academic_year_id = ?
          AND h.enrollment_status = 'Enrolled'
          AND sem.id IN (?, ?)

        GROUP BY
          h.id,
          s.id,
          s.student_number,
          s.first_name,
          s.middle_name,
          s.last_name,
          g.grade_number,
          sec.id,
          sec.section_name,
          gs.id,
          sem.id

        ORDER BY
          g.grade_number,
          sec.section_name,
          s.student_number
      `;

    db.query(
      sql,
      [academicYearId, firstSemester.id, secondSemester.id],
      (err, results) => {
        if (err) {
          console.error("Error calculating annual rankings:", err);

          return res.status(500).json({
            message: "Failed to calculate annual rankings.",
          });
        }

        const studentResults = {};

        results.forEach((row) => {
          const historyId = row.history_id;

          if (!studentResults[historyId]) {
            studentResults[historyId] = {
              history_id: row.history_id,
              student_id: row.student_id,
              student_number: row.student_number,
              first_name: row.first_name,
              middle_name: row.middle_name,
              last_name: row.last_name,
              grade_number: row.grade_number,
              section_id: row.section_id,
              section_name: row.section_name,
              firstSemesterTotals: [],
              secondSemesterTotals: [],
              annual_average: null,
              result_status: "Pending",
              rank: null,
              recommendation: "Pending",
            };
          }

          const required = Number(row.required_components);
          const completed = Number(row.completed_components);
          const weight = Number(row.total_weight);

          const subjectComplete =
            required > 0 && completed === required && weight === 100;

          if (row.semester_id === firstSemester.id) {
            studentResults[historyId].firstSemesterTotals.push(
              subjectComplete ? Number(row.subject_total) : null,
            );
          }

          if (row.semester_id === secondSemester.id) {
            studentResults[historyId].secondSemesterTotals.push(
              subjectComplete ? Number(row.subject_total) : null,
            );
          }
        });

        const rankingList = Object.values(studentResults);

        rankingList.forEach((student) => {
          const first = student.firstSemesterTotals;
          const second = student.secondSemesterTotals;

          const firstComplete =
            first.length > 0 && first.every((mark) => mark !== null);

          const secondComplete =
            second.length > 0 && second.every((mark) => mark !== null);

          let firstAverage = null;
          let secondAverage = null;

          // Calculate first semester average independently
          if (firstComplete) {
            firstAverage =
              first.reduce((sum, mark) => sum + mark, 0) / first.length;

            student.first_semester_average = Number(firstAverage.toFixed(2));
          }

          // Calculate second semester average independently
          if (secondComplete) {
            secondAverage =
              second.reduce((sum, mark) => sum + mark, 0) / second.length;

            student.second_semester_average = Number(secondAverage.toFixed(2));
          }

          // Calculate annual average only when both semesters are complete
          if (firstComplete && secondComplete) {
            const annualAverage = (firstAverage + secondAverage) / 2;

            student.annual_average = Number(annualAverage.toFixed(2));

            student.result_status = "Complete";

            if (student.grade_number === 12) {
              student.recommendation = "Completed";
            } else if (annualAverage >= 50) {
              student.recommendation = "Promote";
            } else {
              student.recommendation = "Repeat";
            }
          }

          delete student.firstSemesterTotals;
          delete student.secondSemesterTotals;
        });

        // Rank students separately within each grade and section
        const groups = {};

        rankingList.forEach((student) => {
          const groupKey = `${student.grade_number}-${student.section_id}`;

          if (!groups[groupKey]) {
            groups[groupKey] = [];
          }

          groups[groupKey].push(student);
        });

        Object.values(groups).forEach((group) => {
          const completeStudents = group
            .filter((student) => student.result_status === "Complete")
            .sort((a, b) => b.annual_average - a.annual_average);

          let currentRank = 0;
          let previousAverage = null;

          completeStudents.forEach((student, index) => {
            if (student.annual_average !== previousAverage) {
              currentRank = index + 1;
            }

            student.rank = currentRank;
            previousAverage = student.annual_average;
          });
        });

        res.json(rankingList);
      },
    );
  });
});
// =====================================
// RANKINGS - LOAD ACADEMIC YEAR SEMESTERS
// =====================================

app.get(
  "/admin/rankings/semesters/:academicYearId",
  requireAdmin,
  (req, res) => {
    const academicYearId = Number(req.params.academicYearId);

    if (!Number.isInteger(academicYearId) || academicYearId <= 0) {
      return res.status(400).json({
        message: "Invalid academic year ID.",
      });
    }

    const sql = `
      SELECT id, semester_name
      FROM semesters
      WHERE academic_year_id = ?
      ORDER BY id ASC
    `;

    db.query(sql, [academicYearId], (err, results) => {
      if (err) {
        console.error("Error loading ranking semesters:", err);

        return res.status(500).json({
          message: "Failed to load semesters.",
        });
      }

      res.json(results);
    });
  },
);
// =====================================
app.post("/admin/promotion/process", requireAdmin, async (req, res) => {
  try {
    const { sourceYearId, nextYearId, gradeNumber } = req.body;

    const sourceId = Number(sourceYearId);
    const nextId = Number(nextYearId);
    const selectedGrade = Number(gradeNumber);

    // Validate inputs
    if (
      !Number.isInteger(sourceId) ||
      !Number.isInteger(nextId) ||
      sourceId <= 0 ||
      nextId <= 0 ||
      sourceId === nextId
    ) {
      return res.status(400).json({
        message: "Invalid academic year selection.",
      });
    }

    if (![9, 10, 11, 12].includes(selectedGrade)) {
      return res.status(400).json({
        message: "Please select a valid grade.",
      });
    }

    // Check academic years
    const years = await queryDatabase(
      `SELECT id, year_name, is_current
       FROM academic_years
       WHERE id IN (?, ?)`,
      [sourceId, nextId],
    );

    const sourceYear = years.find((year) => Number(year.id) === sourceId);

    const nextYear = years.find((year) => Number(year.id) === nextId);

    if (!sourceYear || !nextYear) {
      return res.status(400).json({
        message: "Academic year not found.",
      });
    }

    if (Number(sourceYear.is_current) !== 1) {
      return res.status(400).json({
        message: "The source year must be the current academic year.",
      });
    }

    if (Number(nextYear.is_current) === 1) {
      return res.status(400).json({
        message: "The target year cannot already be the current year.",
      });
    }

    // Process all decisions inside one transaction
    const summary = await runTransaction(async (connection) => {
      const query = (sql, params = []) =>
        queryDatabase(sql, params, connection);
      // Recalculate results inside the transaction
      const results = await calculatePromotionResults(
        sourceId,
        selectedGrade,
        connection,
      );

      if (results.length === 0) {
        throw new Error("No enrolled students found.");
      }

      const counts = {
        promoted: 0,
        repeated: 0,
        completed: 0,
      };

      for (const student of results) {
        let newGradeNumber = Number(student.grade_number);
        let newStatus;

        if (newGradeNumber === 12) {
          newStatus = "Completed";
          counts.completed++;
        } else if (Number(student.annual_average) >= 50) {
          newGradeNumber++;
          newStatus = "Promoted";
          counts.promoted++;
        } else {
          newStatus = "Repeated";
          counts.repeated++;
        }

        // Complete Grade 12 students
        if (newStatus === "Completed") {
          const historyUpdate = await query(
            `UPDATE student_academic_history
             SET enrollment_status = 'Completed'
             WHERE id = ?
               AND enrollment_status = 'Enrolled'`,
            [student.history_id],
          );

          if (historyUpdate.affectedRows !== 1) {
            throw new Error(`Could not complete ${student.student_number}.`);
          }

          const studentUpdate = await query(
            `UPDATE students
             SET student_status = 'Graduated'
             WHERE id = ?
               AND student_status = 'Active'`,
            [student.student_id],
          );

          if (studentUpdate.affectedRows !== 1) {
            throw new Error(
              `Could not update student ${student.student_number}.`,
            );
          }

          continue;
        }

        // Find the target grade
        const targetGrades = await query(
          `SELECT id
           FROM grades
           WHERE grade_number = ?`,
          [newGradeNumber],
        );

        if (targetGrades.length !== 1) {
          throw new Error(`Grade ${newGradeNumber} was not found.`);
        }

        const targetGradeId = targetGrades[0].id;

        // Preserve the same section letter
        const targetSections = await query(
          `SELECT id
           FROM sections
           WHERE grade_id = ?
             AND section_name = ?`,
          [targetGradeId, student.section_name],
        );

        if (targetSections.length !== 1) {
          throw new Error(
            `Section ${student.section_name} was not found in Grade ${newGradeNumber}.`,
          );
        }

        const targetSectionId = targetSections[0].id;

        // Prevent duplicate academic history
        const existingHistory = await query(
          `SELECT id
           FROM student_academic_history
           WHERE student_id = ?
             AND academic_year_id = ?
           LIMIT 1`,
          [student.student_id, nextId],
        );

        if (existingHistory.length > 0) {
          throw new Error(
            `${student.student_number} already has a record in the target academic year.`,
          );
        }

        // Update previous academic history
        const historyUpdate = await query(
          `UPDATE student_academic_history
           SET enrollment_status = ?
           WHERE id = ?
             AND enrollment_status = 'Enrolled'`,
          [newStatus, student.history_id],
        );

        if (historyUpdate.affectedRows !== 1) {
          throw new Error(
            `Could not update academic history for ${student.student_number}.`,
          );
        }

        // Update current student grade and section
        const studentUpdate = await query(
          `UPDATE students
           SET grade_id = ?,
               section_id = ?
           WHERE id = ?
             AND grade_id = ?
             AND section_id = ?
             AND student_status = 'Active'`,
          [
            targetGradeId,
            targetSectionId,
            student.student_id,
            student.grade_id,
            student.section_id,
          ],
        );

        if (studentUpdate.affectedRows !== 1) {
          throw new Error(
            `Could not update student ${student.student_number}.`,
          );
        }

        // Create new academic history
        await query(
          `INSERT INTO student_academic_history (
             student_id,
             academic_year_id,
             grade_id,
             section_id,
             enrollment_status
           )
           VALUES (?, ?, ?, ?, 'Enrolled')`,
          [student.student_id, nextId, targetGradeId, targetSectionId],
        );
      }

      return {
        total: results.length,
        ...counts,
      };
    });

    res.json({
      success: true,
      message: "Student promotion decisions processed successfully!",
      sourceYear: sourceYear.year_name,
      nextYear: nextYear.year_name,
      ...summary,
    });
  } catch (error) {
    console.error("Promotion processing error:", error);

    res.status(400).json({
      message: error.message || "Promotion processing failed.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
