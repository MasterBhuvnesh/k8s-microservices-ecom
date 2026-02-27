const winston = require('winston');

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Custom log format
const logFormat = printf(({ level, message, timestamp, service, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} [${service || 'app'}] ${level}: ${message}${metaStr}`;
});

// Create logger factory
const createLogger = (serviceName, options = {}) => {
    const {
        level = process.env.LOG_LEVEL || 'info',
        logToFile = process.env.LOG_TO_FILE === 'true',
        logDir = 'logs'
    } = options;

    const transports = [
        // Console transport with colors
        new winston.transports.Console({
            format: combine(
                colorize(),
                timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
                logFormat
            )
        })
    ];

    // Add file transports if enabled
    if (logToFile) {
        // All logs
        transports.push(
            new winston.transports.File({
                filename: `${logDir}/${serviceName}-combined.log`,
                format: combine(
                    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
                    logFormat
                )
            })
        );

        // Error logs only
        transports.push(
            new winston.transports.File({
                filename: `${logDir}/${serviceName}-error.log`,
                level: 'error',
                format: combine(
                    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
                    logFormat
                )
            })
        );
    }

    const logger = winston.createLogger({
        level,
        defaultMeta: { service: serviceName },
        format: combine(
            errors({ stack: true }),
            timestamp({ format: 'YYYY-MM-DD HH:mm:ss' })
        ),
        transports
    });

    return logger;
};

// Request logging middleware for Express
const requestLogger = (logger) => {
    return (req, res, next) => {
        const start = Date.now();
        
        res.on('finish', () => {
            const duration = Date.now() - start;
            const logData = {
                method: req.method,
                url: req.originalUrl || req.url,
                status: res.statusCode,
                duration: `${duration}ms`,
                ip: req.ip || req.socket?.remoteAddress
            };

            if (res.statusCode >= 500) {
                logger.error('Request failed', logData);
            } else if (res.statusCode >= 400) {
                logger.warn('Request error', logData);
            } else {
                logger.info('Request completed', logData);
            }
        });

        next();
    };
};

// Error logging middleware for Express
const errorLogger = (logger) => {
    return (err, req, res, next) => {
        logger.error('Unhandled error', {
            error: err.message,
            stack: err.stack,
            method: req.method,
            url: req.originalUrl || req.url
        });
        next(err);
    };
};

module.exports = {
    createLogger,
    requestLogger,
    errorLogger
};
