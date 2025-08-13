import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Relation } from "typeorm";
import type { Project } from "./index";

@Entity("milestones")
export class Milestone {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne('Project', 'milestones')
    @JoinColumn({ name: "projectId" })
    project!: Relation<Project>;

    @Column()
    projectId!: string;

    @Column()
    title!: string;

    @Column("text")
    description!: string;

    @Column({ default: false })
    isCompleted!: boolean;

    @Column({ type: "timestamp", nullable: true })
    completedAt!: Date;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
