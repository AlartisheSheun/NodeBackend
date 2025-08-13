import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Relation } from "typeorm";
import { User } from "./User";

@Entity("refresh_tokens")
export class RefreshToken {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column()
    token!: string;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: "userId" })
    user!: Relation<User>;

    @Column()
    userId!: string;

    @Column()
    expiresAt!: Date;

    @Column({ default: false })
    isRevoked!: boolean;

    @CreateDateColumn()
    createdAt!: Date;

    @Column({ nullable: true })
    revokedAt!: Date;

    @Column({ nullable: true })
    replacedByToken!: string;
}
