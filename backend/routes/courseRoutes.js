
const express = require("express");
const router = express.Router();

const {
  createCourse,
  getCourses
} = require("../controllers/courseController");

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

router.post("/", protect, adminOnly, createCourse);
router.get("/", protect, adminOnly, getCourses);

module.exports = router;
