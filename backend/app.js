
const express = require("express");
require("dotenv").config();
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const groupRoutes = require("./routes/groupRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const courseRoutes = require("./routes/courseRoutes");

const app = express();

const allowedOrigins = [
    process.env.FRONTEND_URL,
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175"
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

app.use(express.json({
    limit: "10kb"
}));

app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/courses", courseRoutes);

app.get("/", (req, res) => {
    res.status(200).json({
        message: "AssignHub API is running"
    });
});

app.get("/api/test-db", async (req, res) => {
    try {
        const prisma = require("./config/prisma");

        await prisma.$connect();

        res.status(200).json({
            message: "Database connected successfully"
        });
    } catch (error) {
        console.error("Database connection error:", error);

        res.status(500).json({
            message: "Database connection failed"
        });
    }
});

app.use((req, res) => {
    res.status(404).json({
        message: "API route not found"
    });
});

app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            message: "Invalid JSON request body"
        });
    }

    if (err.type === "entity.too.large") {
        return res.status(413).json({
            message: "Request body is too large"
        });
    }

    console.error("Server error:", err);

    return res.status(500).json({
        message: "Internal server error"
    });
});

module.exports = app;
