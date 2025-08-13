import { Router } from "express";
import { body } from "express-validator";
import { register, login, getProfile, refreshToken, logout, logoutAll, verifyEmail, resendVerification } from "../controllers/authController";
import { validate } from "../middleware/validator";
import { auth } from "../middleware/auth";
import { UserRole } from "../entities/User";

const router = Router();

// Registration validation
const registerValidation = [
    body("firstName").trim().notEmpty().withMessage("First name is required"),
    body("lastName").trim().notEmpty().withMessage("Last name is required"),
    body("email").isEmail().withMessage("Invalid email address"),
    body("password")
        .isLength({ min: 6 })
        .withMessage("Password must be at least 6 characters long"),
    body("role")
        .isIn(Object.values(UserRole))
        .withMessage("Invalid role specified")
];

// Login validation
const loginValidation = [
    body("email").isEmail().withMessage("Invalid email address"),
    body("password").notEmpty().withMessage("Password is required")
];

// Token validation
const tokenValidation = [
    body("refreshToken").notEmpty().withMessage("Refresh token is required")
];

// Routes
router.post("/register", registerValidation, validate, register);
router.post("/login", loginValidation, validate, login);
router.get("/verify-email/:token", verifyEmail);
router.post("/resend-verification", [
    body("email").isEmail().withMessage("Invalid email address")
], validate, resendVerification);
router.get("/profile", auth, getProfile);
router.post("/refresh-token", tokenValidation, validate, refreshToken);
router.post("/logout", tokenValidation, validate, logout);
router.post("/logout-all", auth, logoutAll);

export default router;
