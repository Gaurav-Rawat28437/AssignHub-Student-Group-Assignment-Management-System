const express = require("express");
const router = express.Router();

const {
  createCourse,
  getCourses,
  enrollStudent,
  getMyCourses
} = require("../controllers/courseController");

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

router.post("/", protect, adminOnly, createCourse);
router.get("/", protect, adminOnly, getCourses);

router.post("/:courseId/enroll", protect, enrollStudent);
router.get("/my-courses", protect, getMyCourses);

module.exports = router;