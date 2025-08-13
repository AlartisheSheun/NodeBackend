import winston from 'winston';
import expressWinston from 'express-winston';

// Request logger
export const requestLogger = expressWinston.logger({
    transports: [
        new winston.transports.File({ filename: 'logs/requests.log' }),
        new winston.transports.Console()
    ],
    format: winston.format.combine(
        winston.format.colorize(),
        winston.format.json()
    ),
    meta: true,
    msg: "HTTP {{req.method}} {{req.url}}",
    expressFormat: true,
    colorize: false
});

// Error logger
export const errorLogger = expressWinston.errorLogger({
    transports: [
        new winston.transports.File({ filename: 'logs/errors.log' }),
        new winston.transports.Console()
    ],
    format: winston.format.combine(
        winston.format.colorize(),
        winston.format.json()
    )
});
