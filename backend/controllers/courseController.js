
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

module.exports = {
  createCourse,
  getCourses
};
