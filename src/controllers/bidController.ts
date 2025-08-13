import { Request, Response } from "express";
import { Bid } from "../entities/Bid";
import { Project } from "../entities/Project";
import { UserRole } from "../entities/User";
import { AppDataSource } from "../data-source";

const bidRepository = AppDataSource.getRepository(Bid);
const projectRepository = AppDataSource.getRepository(Project);

export const createBid = async (req: Request, res: Response) => {
    try {
        const { projectId, price, estimatedDuration } = req.body;
        const user = req.user!;

        if (user.role !== UserRole.CONTRACTOR) {
            return res.status(403).json({ error: "Only contractors can submit bids" });
        }

        // Check if project exists
        const project = await projectRepository.findOne({ where: { id: projectId } });
        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        // Check if contractor already bid on this project
        const existingBid = await bidRepository.findOne({
            where: {
                projectId,
                contractorId: user.id
            }
        });

        if (existingBid) {
            return res.status(400).json({ error: "You have already bid on this project" });
        }

        const bid = bidRepository.create({
            project,
            projectId,
            contractor: user,
            contractorId: user.id,
            price,
            estimatedDuration
        });

        await bidRepository.save(bid);
        return res.status(201).json(bid);
    } catch (error) {
        return res.status(500).json({ error: "Error creating bid" });
    }
};

export const getProjectBids = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.params;
        const user = req.user!;

        const project = await projectRepository.findOne({
            where: { id: projectId },
            relations: ["bids", "bids.contractor"]
        });

        if (!project) {
            return res.status(404).json({ error: "Project not found" });
        }

        // Check access permissions
        if (user.role === UserRole.HOMEOWNER && project.ownerId !== user.id) {
            return res.status(403).json({ error: "Access denied" });
        }

        return res.json(project.bids);
    } catch (error) {
        return res.status(500).json({ error: "Error fetching bids" });
    }
};

export const updateBid = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { price, estimatedDuration } = req.body;
        const user = req.user!;

        const bid = await bidRepository.findOne({
            where: { id },
            relations: ["project"]
        });

        if (!bid) {
            return res.status(404).json({ error: "Bid not found" });
        }

        // Only the contractor who created the bid can update it
        if (bid.contractorId !== user.id) {
            return res.status(403).json({ error: "Access denied" });
        }

        // Update bid
        Object.assign(bid, {
            price: price || bid.price,
            estimatedDuration: estimatedDuration || bid.estimatedDuration
        });

        await bidRepository.save(bid);
        return res.json(bid);
    } catch (error) {
        return res.status(500).json({ error: "Error updating bid" });
    }
};

export const acceptBid = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const user = req.user!;

        const bid = await bidRepository.findOne({
            where: { id },
            relations: ["project"]
        });

        if (!bid) {
            return res.status(404).json({ error: "Bid not found" });
        }

        // Only the project owner can accept bids
        if (user.role !== UserRole.HOMEOWNER || bid.project.ownerId !== user.id) {
            return res.status(403).json({ error: "Access denied" });
        }

        // Accept the bid and reject others
        await bidRepository.update(
            { projectId: bid.projectId },
            { isAccepted: false }
        );

        bid.isAccepted = true;
        await bidRepository.save(bid);

        return res.json(bid);
    } catch (error) {
        return res.status(500).json({ error: "Error accepting bid" });
    }
};
