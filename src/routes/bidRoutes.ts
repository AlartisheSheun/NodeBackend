import { Router } from "express";
import { body } from "express-validator";
import { createBid, getProjectBids, updateBid, acceptBid } from "../controllers/bidController";
import { auth } from "../middleware/auth";
import { validate } from "../middleware/validator";

const router = Router();

// Bid validation rules
const bidValidation = [
    body("projectId").isUUID().withMessage("Valid project ID is required"),
    body("price")
        .isFloat({ min: 0 })
        .withMessage("Price must be a positive number"),
    body("estimatedDuration")
        .isInt({ min: 1 })
        .withMessage("Estimated duration must be a positive integer")
];

// Update bid validation rules
const updateBidValidation = [
    body("price")
        .optional()
        .isFloat({ min: 0 })
        .withMessage("Price must be a positive number"),
    body("estimatedDuration")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Estimated duration must be a positive integer")
];

// Routes
router.post("/", auth, bidValidation, validate, createBid);
router.get("/project/:projectId", auth, getProjectBids);
router.patch("/:id", auth, updateBidValidation, validate, updateBid);
router.post("/:id/accept", auth, acceptBid);

export default router;
