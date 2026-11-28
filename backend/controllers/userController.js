
const prisma = require("../config/prisma");

const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.user.id
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    return res.status(200).json({
      message: "Profile fetched successfully",
      user
    });

  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      message: "Failed to fetch profile"
    });
  }
};

const getAllStudents = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        message: "Invalid pagination parameters. Limit must be between 1 and 100."
      });
    }

    const skip = (page - 1) * limit;

    const [students, totalStudents] = await prisma.$transaction([
      prisma.user.findMany({
        where: {
          role: "STUDENT"
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true
        },
        orderBy: {
          createdAt: "desc"
        },
        skip,
        take: limit
      }),
      prisma.user.count({
        where: {
          role: "STUDENT"
        }
      })
    ]);

    return res.status(200).json({
      message: "Students fetched successfully",
      count: students.length,
      totalStudents,
      currentPage: page,
      totalPages: Math.ceil(totalStudents / limit),
      students
    });

  } catch (error) {
    console.error("Get all students error:", error);

    return res.status(500).json({
      message: "Failed to fetch students"
    });
  }
};

module.exports = {
  getProfile,
  getAllStudents
};
