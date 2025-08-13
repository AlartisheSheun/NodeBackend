import { Router } from "express";
import { body } from "express-validator";
import { createProject, getProjects, getProjectById, updateProject, deleteProject } from "../controllers/projectController";
import { auth } from "../middleware/auth";
import { validate } from "../middleware/validator";

const router = Router();

// Project validation rules
const projectValidation = [
    body("title").trim().notEmpty().withMessage("Title is required"),
    body("description").trim().notEmpty().withMessage("Description is required"),
    body("location").trim().notEmpty().withMessage("Location is required")
];

// Update project validation rules
const updateProjectValidation = [
    body("title").optional().trim().notEmpty().withMessage("Title cannot be empty"),
    body("description").optional().trim().notEmpty().withMessage("Description cannot be empty"),
    body("location").optional().trim().notEmpty().withMessage("Location cannot be empty"),
    body("isCompleted").optional().isBoolean().withMessage("isCompleted must be a boolean")
];

// Routes
router.post("/", auth, projectValidation, validate, createProject);
router.get("/", auth, getProjects);
router.get("/:id", auth, getProjectById);
router.put("/:id", auth, updateProjectValidation, validate, updateProject);
router.patch("/:id", auth, updateProjectValidation, validate, updateProject);
router.delete("/:id", auth, deleteProject);

export default router;
