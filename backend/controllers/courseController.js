
const prisma = require("../config/prisma");

const createCourse = async (req, res) => {
  try {
    const { name, code, description } = req.body;

    if (!name || !code) {
      return res.status(400).json({
        message: "Course name and code are required"
      });
    }

    const course = await prisma.course.create({
      data: {
        name,
        code,
        description,
        professorId: req.user.id
      }
    });

    res.status(201).json({
      message: "Course created successfully",
      course
    });
  } catch (error) {
    res.status(500).json({
      message: "Course creation failed",
      error: error.message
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
      }
    });

    res.status(200).json({
      count: courses.length,
      courses
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch courses",
      error: error.message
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
      where: { id: courseId }
    });

    if (!course) {
      return res.status(404).json({
        message: "Course not found"
      });
    }

    const enrollment = await prisma.courseEnrollment.upsert({
      where: {
        courseId_studentId: {
          courseId,
          studentId
        }
      },
      update: {},
      create: {
        courseId,
        studentId
      }
    });

    return res.status(200).json({
      message: "Student enrolled successfully",
      enrollment
    });
  } catch (error) {
    return res.status(500).json({
      message: "Course enrollment failed",
      error: error.message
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
      }
    });

    return res.status(200).json({
      count: enrollments.length,
      courses: enrollments.map(item => item.course)
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch enrolled courses",
      error: error.message
    });
  }
};


module.exports = {
  createCourse,
  getCourses,
  enrollStudent,
  getMyCourses
};
