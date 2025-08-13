import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Relation } from "typeorm";
import { User } from "./index";
import type { Project } from "./index";

@Entity("bids")
export class Bid {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @ManyToOne('Project', 'bids')
    @JoinColumn({ name: "projectId" })
    project!: Relation<Project>;

    @Column()
    projectId!: string;

    @ManyToOne(() => User, { eager: true })
    @JoinColumn({ name: "contractorId" })
    contractor!: Relation<User>;

    @Column()
    contractorId!: string;

    @Column("decimal", { precision: 10, scale: 2 })
    price!: number;

    @Column("integer")
    estimatedDuration!: number; // in days

    @Column({ default: false })
    isAccepted!: boolean;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
