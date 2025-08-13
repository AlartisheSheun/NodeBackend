import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn, Relation } from "typeorm";
import { User, Bid, Milestone } from "./index";

@Entity("projects")
export class Project {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column()
    title!: string;

    @Column("text")
    description!: string;

    @Column()
    location!: string;

    @Column({ default: false })
    isCompleted!: boolean;

    @ManyToOne(() => User, { eager: true })
    @JoinColumn({ name: "ownerId" })
    owner!: Relation<User>;

    @Column()
    ownerId!: string;

    @OneToMany(() => Bid, bid => bid.project)
    bids!: Relation<Bid>[];

    @OneToMany('Milestone', 'project')
    milestones!: Relation<Milestone>[];

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
