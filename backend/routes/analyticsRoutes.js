
const express = require("express");
const router = express.Router();

const {
  getDashboardAnalytics,
  getIndividualAssignmentAnalytics
} = require("../controllers/analyticsController");

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

router.get("/", protect, adminOnly, getDashboardAnalytics);

router.get(
  "/assignments/:id/individual-analytics",
  protect,
  adminOnly,
  getIndividualAssignmentAnalytics
);

module.exports = router;
