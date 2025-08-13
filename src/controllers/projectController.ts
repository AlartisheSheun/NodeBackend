import { Request, Response } from "express";
import { Project } from "../entities/Project";
import { UserRole } from "../entities/User";
import { AppDataSource } from "../data-source";

const projectRepository = AppDataSource.getRepository(Project);

export const createProject = async (req: Request, res: Response) => {
    try {
        const { title, description, location } = req.body;
        const user = req.user!;

        if (user.role !== UserRole.HOMEOWNER) {
            res.status(403).json({ error: "Only homeowners can create projects" });
            return;
        }

        const project = projectRepository.create({
            title,
            description,
            location,
            owner: user,
            ownerId: user.id
        });

        await projectRepository.save(project);
        res.status(201).json(project);
    } catch (error) {
        res.status(500).json({ error: "Error creating project" });
    }
};

export const getProjects = async (req: Request, res: Response) => {
    try {
        const user = req.user!;
        let projects;

        switch (user.role) {
            case UserRole.HOMEOWNER:
                projects = await projectRepository.find({
                    where: { ownerId: user.id },
                    relations: ["bids", "milestones"]
                });
                break;
            case UserRole.CONTRACTOR:
                // Contractors can see all projects
                projects = await projectRepository.find({
                    relations: ["bids", "milestones", "owner"]
                });
                break;
            case UserRole.PROJECT_MANAGER:
                projects = await projectRepository.find({
                    relations: ["bids", "milestones"]
                });
                break;
            default:
                res.status(403).json({ error: "Invalid user role" });
                return;
        }

        return res.json(projects);
    } catch (error) {
        return res.status(500).json({ error: "Error fetching projects" });
    }
};

export const getProjectById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const user = req.user!;

        const project = await projectRepository.findOne({
            where: { id },
            relations: ["bids", "milestones", "owner"]
        });

        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        // Only homeowners are restricted to their own projects
        if (user.role === UserRole.HOMEOWNER && project.ownerId !== user.id) {
            return res.status(403).json({ error: "Access denied" });
        }

        return res.json(project);
    } catch (error: any) {
        console.error("Error fetching project:", error);
        return res.status(500).json({ 
            error: "Error fetching project", 
            details: error.message || "Unknown error occurred"
        });
    }
};

export const updateProject = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { title, description, location, isCompleted } = req.body;
        const user = req.user!;

        const project = await projectRepository.findOne({ where: { id } });

        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        // Check update permissions
        if (user.role === UserRole.HOMEOWNER) {
            // Homeowners can only update their own projects
            if (project.ownerId !== user.id) {
                return res.status(403).json({ error: "Access denied. Homeowners can only update their own projects" });
            }
        } else if (user.role !== UserRole.CONTRACTOR) {
            // Only contractors and homeowners can update projects
            return res.status(403).json({ error: "Access denied. Only contractors and project owners can update projects" });
        }

        // Update project fields
        Object.assign(project, {
            ...(title !== undefined && { title }),
            ...(description !== undefined && { description }),
            ...(location !== undefined && { location }),
            ...(isCompleted !== undefined && { isCompleted })
        });

        await projectRepository.save(project);
        return res.json(project);
    } catch (error) {
        return res.status(500).json({ error: "Error updating project" });
    }
};

export const deleteProject = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const user = req.user!;

        const project = await projectRepository.findOne({ where: { id } });

        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        // Only homeowner can delete their own project
        if (user.role === UserRole.HOMEOWNER && project.ownerId !== user.id) {
            return res.status(403).json({ error: "Access denied" });
        }

        await projectRepository.remove(project);
        return res.status(204).send();
    } catch (error) {
        return res.status(500).json({ error: "Error deleting project" });
    }
};
