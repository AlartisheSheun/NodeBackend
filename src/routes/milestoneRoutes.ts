import { Router } from "express";
import { body } from "express-validator";
import { createMilestone, getProjectMilestones, updateMilestone, deleteMilestone } from "../controllers/milestoneController";
import { auth } from "../middleware/auth";
import { validate } from "../middleware/validator";

const router = Router();

// Milestone validation rules
const milestoneValidation = [
    body("projectId").isUUID().withMessage("Valid project ID is required"),
    body("title").trim().notEmpty().withMessage("Title is required"),
    body("description").trim().notEmpty().withMessage("Description is required")
];

// Update milestone validation rules
const updateMilestoneValidation = [
    body("title").optional().trim().notEmpty().withMessage("Title cannot be empty"),
    body("description").optional().trim().notEmpty().withMessage("Description cannot be empty"),
    body("isCompleted").optional().isBoolean().withMessage("isCompleted must be a boolean")
];

// Routes
router.post("/", auth, milestoneValidation, validate, createMilestone);
router.get("/project/:projectId", auth, getProjectMilestones);
router.patch("/:id", auth, updateMilestoneValidation, validate, updateMilestone);
router.delete("/:id", auth, deleteMilestone);

export default router;
