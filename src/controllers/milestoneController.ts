import { Request, Response } from "express";
import { Milestone } from "../entities/Milestone";
import { Project } from "../entities/Project";
import { UserRole } from "../entities/User";
import { AppDataSource } from "../data-source";

const milestoneRepository = AppDataSource.getRepository(Milestone);
const projectRepository = AppDataSource.getRepository(Project);

export const createMilestone = async (req: Request, res: Response) => {
    try {
        const { projectId, title, description } = req.body;
        const user = req.user!;

        // Find project
        const project = await projectRepository.findOne({ where: { id: projectId } });
        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        // Only project owner and project manager can create milestones
        if (user.role === UserRole.CONTRACTOR || 
            (user.role === UserRole.HOMEOWNER && project.ownerId !== user.id)) {
            return res.status(403).json({ error: "Access denied" });
        }

        const milestone = milestoneRepository.create({
            project,
            projectId,
            title,
            description
        });

        await milestoneRepository.save(milestone);
        return res.status(201).json(milestone);
    } catch (error) {
        return res.status(500).json({ error: "Error creating milestone" });
    }
};

export const getProjectMilestones = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.params;
        const user = req.user!;

        const project = await projectRepository.findOne({
            where: { id: projectId },
            relations: ["milestones"]
        });

        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        // Check access permissions
        if (user.role === UserRole.HOMEOWNER && project.ownerId !== user.id) {
            return res.status(403).json({ error: "Access denied" });
        }

        return res.json(project.milestones);
    } catch (error) {
        return res.status(500).json({ error: "Error fetching milestones" });
    }
};

export const updateMilestone = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { title, description, isCompleted } = req.body;
        const user = req.user!;

        const milestone = await milestoneRepository.findOne({
            where: { id },
            relations: ["project"]
        });

        if (!milestone) {
            return res.status(404).json({ error: "Milestone not found" });
        }

        // Check permissions
        if (user.role === UserRole.CONTRACTOR || 
            (user.role === UserRole.HOMEOWNER && milestone.project.ownerId !== user.id)) {
            return res.status(403).json({ error: "Access denied" });
        }

        // Update milestone
        Object.assign(milestone, {
            title: title || milestone.title,
            description: description || milestone.description,
            isCompleted: isCompleted !== undefined ? isCompleted : milestone.isCompleted,
            completedAt: isCompleted ? new Date() : milestone.completedAt
        });

        await milestoneRepository.save(milestone);
        return res.json(milestone);
    } catch (error) {
        return res.status(500).json({ error: "Error updating milestone" });
    }
};

export const deleteMilestone = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const user = req.user!;

        const milestone = await milestoneRepository.findOne({
            where: { id },
            relations: ["project"]
        });

        if (!milestone) {
            return res.status(404).json({ error: "Milestone not found" });
        }

        // Check permissions
        if (user.role === UserRole.CONTRACTOR || 
            (user.role === UserRole.HOMEOWNER && milestone.project.ownerId !== user.id)) {
            return res.status(403).json({ error: "Access denied" });
        }

        await milestoneRepository.remove(milestone);
        return res.status(204).send();
    } catch (error) {
        return res.status(500).json({ error: "Error deleting milestone" });
    }
};
