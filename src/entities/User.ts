// src/entities/User.ts - Example of how to fix entity properties
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm";

export enum UserRole {
    HOMEOWNER = "homeowner",
    CONTRACTOR = "contractor",
    PROJECT_MANAGER = "project_manager",
    ADMIN = "admin"
}

@Entity()
export class User {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column()
    firstName!: string;

    @Column()
    lastName!: string;

    @Column({ unique: true })
    email!: string;

    @Column()
    password!: string;

    @Column({
        type: "enum",
        enum: UserRole,
        default: UserRole.HOMEOWNER
    })
    role!: UserRole;

    @Column({ default: false })
    isVerified!: boolean;

    @Column({ nullable: true })
    verificationToken?: string;

    @Column({ type: 'timestamp', nullable: true })
    verificationTokenExpiry?: Date;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}