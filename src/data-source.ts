import { DataSource } from "typeorm";
import { User } from "./entities/User";
import { Project } from "./entities/Project";
import { Bid } from "./entities/Bid";
import { Milestone } from "./entities/Milestone";

export const AppDataSource = new DataSource({
    type: "postgres",
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432"),
    username: process.env.DB_USERNAME || "postgres",
    password: process.env.DB_PASSWORD || "Temmitope92*",
    database: process.env.DB_NAME || "construction_tech",
    synchronize: process.env.NODE_ENV !== "production",
    logging: process.env.NODE_ENV !== "production",
    entities: [User, Project, Bid, Milestone],
    migrations: [],
    subscribers: []
});
