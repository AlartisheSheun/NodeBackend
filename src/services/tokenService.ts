import jwt, { Secret, SignOptions } from 'jsonwebtoken';
import { randomBytes } from 'crypto';
import { User } from '../entities/User';
import { RefreshToken } from '../entities/RefreshToken';
import { AppDataSource } from '../data-source';

const refreshTokenRepository = AppDataSource.getRepository(RefreshToken);

export interface TokenPayload {
    userId: string;
    role: string;
}

class TokenService {
    // Generate access token
    generateAccessToken(user: User): string {
        const secret = process.env.JWT_SECRET;
        
        if (!secret) {
            throw new Error('JWT_SECRET environment variable is not defined');
        }
        
        const expiration = process.env.JWT_EXPIRATION || '15m';
        
        return jwt.sign(
            { userId: user.id, role: user.role },
            secret as Secret,
            { expiresIn: expiration } as SignOptions
        );
    }

    // Generate refresh token
    async generateRefreshToken(user: User): Promise<string> {
        try {
            // Create a refresh token that expires in 7 days
            const expiresIn = new Date();
            expiresIn.setDate(expiresIn.getDate() + 7);

            // Generate a random token
            const token = randomBytes(40).toString('hex');

            // Save the refresh token
            const refreshToken = refreshTokenRepository.create({
                token,
                user,
                userId: user.id,
                expiresAt: expiresIn
            });

            await refreshTokenRepository.save(refreshToken);
            return token;
        } catch (error) {
            console.error('Error generating refresh token:', error);
            throw new Error('Failed to generate refresh token');
        }
    }

    // Verify refresh token and generate new tokens
    async refreshTokens(refreshToken: string): Promise<{ accessToken: string; refreshToken: string } | null> {
        try {
            const token = await refreshTokenRepository.findOne({
                where: { token: refreshToken, isRevoked: false },
                relations: ['user']
            });

            if (!token || new Date() > token.expiresAt) {
                return null;
            }

            // Generate new tokens
            const newAccessToken = this.generateAccessToken(token.user);
            const newRefreshToken = await this.generateRefreshToken(token.user);

            // Revoke the old refresh token
            token.isRevoked = true;
            token.revokedAt = new Date();
            token.replacedByToken = newRefreshToken;
            await refreshTokenRepository.save(token);

            return {
                accessToken: newAccessToken,
                refreshToken: newRefreshToken
            };
        } catch (error) {
            console.error('Error refreshing tokens:', error);
            return null;
        }
    }

    // Revoke refresh token
    async revokeToken(token: string): Promise<boolean> {
        try {
            const refreshToken = await refreshTokenRepository.findOne({
                where: { token, isRevoked: false }
            });

            if (!refreshToken) {
                return false;
            }

            // Revoke the token
            refreshToken.isRevoked = true;
            refreshToken.revokedAt = new Date();
            await refreshTokenRepository.save(refreshToken);

            return true;
        } catch (error) {
            console.error('Error revoking token:', error);
            return false;
        }
    }

    // Revoke all refresh tokens for a user
    async revokeAllUserTokens(userId: string): Promise<void> {
        try {
            const tokens = await refreshTokenRepository.find({
                where: { userId, isRevoked: false }
            });

            for (const token of tokens) {
                token.isRevoked = true;
                token.revokedAt = new Date();
            }

            await refreshTokenRepository.save(tokens);
        } catch (error) {
            console.error('Error revoking all user tokens:', error);
            throw new Error('Failed to revoke user tokens');
        }
    }

    // Clean up expired tokens (should be run periodically)
    async removeExpiredTokens(): Promise<void> {
        try {
            const now = new Date();
            await refreshTokenRepository
                .createQueryBuilder()
                .delete()
                .where('expiresAt < :now', { now })
                .execute();
        } catch (error) {
            console.error('Error removing expired tokens:', error);
            throw new Error('Failed to remove expired tokens');
        }
    }

    // Verify access token
    verifyAccessToken(token: string): TokenPayload | null {
        try {
            const secret = process.env.JWT_SECRET;
            
            if (!secret) {
                throw new Error('JWT_SECRET environment variable is not defined');
            }

            const decoded = jwt.verify(token, secret as Secret) as TokenPayload;
            return decoded;
        } catch (error) {
            console.error('Error verifying access token:', error);
            return null;
        }
    }
}

export const tokenService = new TokenService();