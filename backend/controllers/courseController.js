
const prisma = require("../config/prisma");

const createCourse = async (req, res) => {
  try {
    const { name, code, description } = req.body;

    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanCode = typeof code === "string"
      ? code.trim().toUpperCase()
      : "";
    const cleanDescription = typeof description === "string"
      ? description.trim()
      : "";

    if (!cleanName || !cleanCode) {
      return res.status(400).json({
        message: "Course name and code are required"
      });
    }

    if (cleanName.length < 3 || cleanName.length > 100) {
      return res.status(400).json({
        message: "Course name must be between 3 and 100 characters"
      });
    }

    if (!/^[A-Z0-9-]{2,20}$/.test(cleanCode)) {
      return res.status(400).json({
        message: "Course code must contain 2-20 letters, numbers, or hyphens"
      });
    }

    if (cleanDescription.length > 1000) {
      return res.status(400).json({
        message: "Course description cannot exceed 1000 characters"
      });
    }

    const existingCourse = await prisma.course.findUnique({
      where: {
        code: cleanCode
      }
    });

    if (existingCourse) {
      return res.status(409).json({
        message: "A course with this code already exists"
      });
    }

    const course = await prisma.course.create({
      data: {
        name: cleanName,
        code: cleanCode,
        description: cleanDescription || null,
        professorId: req.user.id
      }
    });

    return res.status(201).json({
      message: "Course created successfully",
      course
    });

  } catch (error) {
    console.error("Create course error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "A course with this code already exists"
      });
    }

    return res.status(500).json({
      message: "Course creation failed"
    });
  }
};

const getCourses = async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      where: {
        professorId: req.user.id
      },
      include: {
        _count: {
          select: {
            students: true,
            assignments: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return res.status(200).json({
      message: "Courses fetched successfully",
      count: courses.length,
      courses
    });

  } catch (error) {
    console.error("Get courses error:", error);

    return res.status(500).json({
      message: "Failed to fetch courses"
    });
  }
};

const enrollStudent = async (req, res) => {
  try {
    const courseId = Number(req.params.courseId);
    const studentId = req.user.id;

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({
        message: "Invalid course ID"
      });
    }

    if (req.user.role !== "STUDENT") {
      return res.status(403).json({
        message: "Only students can enroll in courses"
      });
    }

    const course = await prisma.course.findUnique({
      where: {
        id: courseId
      }
    });

    if (!course) {
      return res.status(404).json({
        message: "Course not found"
      });
    }

    const existingEnrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_studentId: {
          courseId,
          studentId
        }
      }
    });

    if (existingEnrollment) {
      return res.status(409).json({
        message: "You are already enrolled in this course"
      });
    }

    const enrollment = await prisma.courseEnrollment.create({
      data: {
        courseId,
        studentId
      }
    });

    return res.status(201).json({
      message: "Student enrolled successfully",
      enrollment
    });

  } catch (error) {
    console.error("Student enrollment error:", error);

    if (error.code === "P2002") {
      return res.status(409).json({
        message: "You are already enrolled in this course"
      });
    }

    return res.status(500).json({
      message: "Course enrollment failed"
    });
  }
};

const getMyCourses = async (req, res) => {
  try {
    if (req.user.role !== "STUDENT") {
      return res.status(403).json({
        message: "Only students can view enrolled courses"
      });
    }

    const enrollments = await prisma.courseEnrollment.findMany({
      where: {
        studentId: req.user.id
      },
      include: {
        course: {
          include: {
            _count: {
              select: {
                students: true,
                assignments: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    const courses = enrollments.map(item => item.course);

    return res.status(200).json({
      message: "Enrolled courses fetched successfully",
      count: courses.length,
      courses
    });

  } catch (error) {
    console.error("Get enrolled courses error:", error);

    return res.status(500).json({
      message: "Failed to fetch enrolled courses"
    });
  }
};

module.exports = {
  createCourse,
  getCourses,
  enrollStudent,
  getMyCourses
};
