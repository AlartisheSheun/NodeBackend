import { Request, Response } from "express";
import { User, UserRole } from "../entities/User";
import { AppDataSource } from "../data-source";
import bcrypt from "bcryptjs";
import jwt, { Secret, SignOptions } from "jsonwebtoken";
import { emailService } from "../services/emailService";
import crypto from 'crypto';

// Error types
class AuthError extends Error {
    constructor(public statusCode: number, message: string) {
        super(message);
        this.name = 'AuthError';
    }
}

// Input validation types
interface RegisterInput {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: UserRole;
}

interface LoginInput {
    email: string;
    password: string;
}

// Extend Request type to include user
declare global {
    namespace Express {
        interface Request {
            user?: User;
        }
    }
}

// Repository instance
const userRepository = AppDataSource.getRepository(User);

// Password validation
const isPasswordValid = (password: string): boolean => {
    const minLength = 6;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    
    return password.length >= minLength && hasUpperCase && hasLowerCase && hasNumbers;
};

// User response serialization
const serializeUser = (user: User) => ({
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role
});

const generateToken = (user: User): string => {
    const secret = process.env.JWT_SECRET;
    
    if (!secret) {
        throw new Error('JWT_SECRET environment variable is not defined');
    }
    
    const expiration = process.env.JWT_EXPIRATION || '24h';
    
    return jwt.sign(
        { userId: user.id, role: user.role },
        secret as Secret,
        { expiresIn: expiration } as SignOptions
    );
};

// Generate verification token
const generateVerificationToken = (): string => {
    return crypto.randomBytes(32).toString('hex');
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
    try {
        const { token } = req.params;

        const user = await userRepository.findOne({
            where: { verificationToken: token }
        });

        if (!user) {
            throw new AuthError(404, 'Invalid verification token');
        }

        if (user.isVerified) {
            throw new AuthError(400, 'Email already verified');
        }

        if (user.verificationTokenExpiry && user.verificationTokenExpiry < new Date()) {
            throw new AuthError(400, 'Verification token has expired');
        }

        // Update user verification status
        user.isVerified = true;
        user.verificationToken = undefined;
        user.verificationTokenExpiry = undefined;
        await userRepository.save(user);

        res.status(200).json({ message: 'Email verified successfully' });
    } catch (error) {
        if (error instanceof AuthError) {
            res.status(error.statusCode).json({ message: error.message });
        } else {
            res.status(500).json({ message: 'Internal server error' });
        }
    }
};

export const resendVerification = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email } = req.body;

        const user = await userRepository.findOne({ where: { email } });
        if (!user) {
            throw new AuthError(404, 'User not found');
        }

        if (user.isVerified) {
            throw new AuthError(400, 'Email already verified');
        }

        // Generate new verification token
        const verificationToken = generateVerificationToken();
        const verificationTokenExpiry = new Date();
        verificationTokenExpiry.setHours(verificationTokenExpiry.getHours() + 24);

        user.verificationToken = verificationToken;
        user.verificationTokenExpiry = verificationTokenExpiry;
        await userRepository.save(user);

        // Send new verification email
        await emailService.sendVerificationEmail(user, verificationToken);

        res.status(200).json({ message: 'Verification email resent successfully' });
    } catch (error) {
        if (error instanceof AuthError) {
            res.status(error.statusCode).json({ message: error.message });
        } else {
            res.status(500).json({ message: 'Internal server error' });
        }
    }
};

export const register = async (req: Request, res: Response) => {
    try {
        const { firstName, lastName, email, password, role } = req.body as RegisterInput;

        // Validate required fields
        if (!firstName || !lastName || !email || !password || !role) {
            throw new AuthError(400, "All fields are required");
        }

        // Check if user already exists
        const existingUser = await userRepository.findOne({ where: { email } });
        if (existingUser) {
            throw new AuthError(400, "Email already in use");
        }

        // Validate password
        if (!isPasswordValid(password)) {
            throw new AuthError(400, "Password must be at least 6 characters long and contain uppercase, lowercase, and numbers");
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create new user
        const user = userRepository.create({
            firstName,
            lastName,
            email,
            password: hashedPassword,
            role
        });

        await userRepository.save(user);

        // Generate JWT token
        const token = generateToken(user);

        return res.status(201).json({
            user: serializeUser(user),
            token
        });
    } catch (error) {
        if (error instanceof AuthError) {
            return res.status(error.statusCode).json({ error: error.message });
        }
        console.error('Registration error:', error);
        return res.status(500).json({ error: "Error registering user" });
    }
};

export const login = async (req: Request, res: Response): Promise<Response> => {
    try {
        const { email, password } = req.body as LoginInput;

        // Validate required fields
        if (!email || !password) {
            throw new AuthError(400, "Email and password are required");
        }

        // Find user
        const user = await userRepository.findOne({ where: { email } });
        if (!user) {
            throw new AuthError(401, "Invalid credentials");
        }

        // Check password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            throw new AuthError(401, "Invalid credentials");
        }

        // Generate JWT token
        const token = generateToken(user);

        return res.json({
            user: serializeUser(user),
            token
        });
    } catch (error) {
        if (error instanceof AuthError) {
            return res.status(error.statusCode).json({ error: error.message });
        }
        console.error('Login error:', error);
        return res.status(500).json({ error: "Error logging in" });
    }
};

export const getProfile = async (req: Request, res: Response): Promise<Response> => {
    try {
        const user = req.user;
        
        if (!user) {
            return res.status(401).json({ error: "User not authenticated" });
        }

        return res.json(serializeUser(user));
    } catch (error) {
        console.error('Get profile error:', error);
        return res.status(500).json({ error: "Error fetching profile" });
    }
};

// Import token service - make sure this path is correct
import { tokenService } from '../services/tokenService';

export const refreshToken = async (req: Request, res: Response): Promise<Response> => {
    try {
        const { refreshToken: token } = req.body;

        if (!token) {
            return res.status(400).json({ error: "Refresh token is required" });
        }

        const tokens = await tokenService.refreshTokens(token);
        
        if (!tokens) {
            return res.status(401).json({ error: "Invalid or expired refresh token" });
        }

        return res.json({
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken
        });
    } catch (error) {
        console.error('Token refresh error:', error);
        return res.status(500).json({ error: "Error refreshing tokens" });
    }
};

export const logout = async (req: Request, res: Response): Promise<Response> => {
    try {
        const { refreshToken: token } = req.body;

        if (!token) {
            return res.status(400).json({ error: "Refresh token is required" });
        }

        const success = await tokenService.revokeToken(token);
        
        if (!success) {
            return res.status(400).json({ error: "Invalid token" });
        }

        return res.json({ message: "Successfully logged out" });
    } catch (error) {
        console.error('Logout error:', error);
        return res.status(500).json({ error: "Error during logout" });
    }
};

export const logoutAll = async (req: Request, res: Response): Promise<Response> => {
    try {
        const user = req.user;
        
        if (!user) {
            return res.status(401).json({ error: "User not authenticated" });
        }
        
        await tokenService.revokeAllUserTokens(user.id);
        
        return res.json({ message: "Successfully logged out from all devices" });
    } catch (error) {
        console.error('Logout all error:', error);
        return res.status(500).json({ error: "Error during logout from all devices" });
    }
};