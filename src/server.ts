import "reflect-metadata";
import express, { Express } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { AppDataSource } from "./data-source";
import authRoutes from "./routes/authRoutes";
import projectRoutes from "./routes/projectRoutes";
import bidRoutes from "./routes/bidRoutes";
import milestoneRoutes from "./routes/milestoneRoutes";

export const createServer = async (): Promise<Express> => {
    // Load environment variables based on NODE_ENV
    dotenv.config({
        path: process.env.NODE_ENV === 'test' 
            ? './src/__tests__/.env.test'
            : '.env'
    });

    const app = express();

    // Middleware
    app.use(cors());
    app.use(express.json());

    // Routes
    app.use("/api/auth", authRoutes);
    app.use("/api/projects", projectRoutes);
    app.use("/api/bids", bidRoutes);
    app.use("/api/milestones", milestoneRoutes);

    return app;
};

// Create and start the server
const startServer = async () => {
    const app = await createServer();
app.get("/", (_req, res) => {
    res.json({ message: "Welcome to Construction Tech API" });
});

    const PORT = process.env.PORT || 3000;

    await AppDataSource.initialize();
    console.log("Database connected successfully");
    
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

// Start the server if this file is run directly
if (require.main === module) {
    startServer().catch(error => {
        console.error("Error starting server:", error);
        process.exit(1);
    });
}
