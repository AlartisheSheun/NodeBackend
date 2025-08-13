import nodemailer from 'nodemailer';
import { User } from '../entities/User';

export class EmailService {
    private transporter: nodemailer.Transporter;

    constructor() {
        this.transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.GMAIL_USER,
                pass: process.env.GMAIL_APP_PASSWORD // Use app-specific password
            }
        });
    }

    async sendVerificationEmail(user: User, verificationToken: string): Promise<void> {
        const verificationLink = `${process.env.API_URL}/api/auth/verify-email/${verificationToken}`;

        const mailOptions = {
            from: process.env.GMAIL_USER,
            to: user.email,
            subject: 'Verify Your Construction Tech Platform Account',
            html: `
                <h1>Welcome to Construction Tech Platform!</h1>
                <p>Thank you for registering. Please verify your email by clicking the link below:</p>
                <a href="${verificationLink}">Verify Email</a>
                <p>This link will expire in 24 hours.</p>
                <p>If you didn't create this account, please ignore this email.</p>
            `
        };

        try {
            await this.transporter.sendMail(mailOptions);
        } catch (error) {
            console.error('Error sending verification email:', error);
            throw new Error('Failed to send verification email');
        }
    }
}

export const emailService = new EmailService();
