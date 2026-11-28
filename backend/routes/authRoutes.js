
const express = require("express");
const router = express.Router();

const {
    register,
    login,
    logout
} = require("../controllers/authController");

const {
    loginLimiter,
    registerLimiter
} = require("../middleware/rateLimitMiddleware");

router.post("/register", registerLimiter, register);
router.post("/login", loginLimiter, login);
router.post("/logout", logout);

module.exports = router;
