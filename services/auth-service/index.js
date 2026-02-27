const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { createLogger, requestLogger } = require('common-logger');

const app = express();
const logger = createLogger('auth-service');

app.use(express.json());
app.use(requestLogger(logger));

// ==================== JSON FILE DATABASE ====================

const DATA_FILE = path.join(__dirname, 'data', 'users.json');

// Read data from JSON file
const readData = () => {
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return { users: [], nextId: 1, tokenBlacklist: [] };
    }
};

// Write data to JSON file
const writeData = (data) => {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

// ==================== HELPER FUNCTIONS ====================

const findUserByEmail = (email) => {
    const data = readData();
    return data.users.find(u => u.email === email);
};

const findUserById = (id) => {
    const data = readData();
    return data.users.find(u => u.id === id);
};

const isTokenBlacklisted = (token) => {
    const data = readData();
    return data.tokenBlacklist.includes(token);
};

const blacklistToken = (token) => {
    const data = readData();
    if (!data.tokenBlacklist.includes(token)) {
        data.tokenBlacklist.push(token);
        writeData(data);
    }
};

// Token generation
const generateToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            role: user.role,
            service: 'auth'
        },
        process.env.JWT_SECRET || 'your-super-secret-jwt-key',
        { expiresIn: '1h' }
    );
};

// ==================== AUTH ENDPOINTS ====================

// Login - returns JWT
app.post('/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        logger.debug('Login attempt', { email });

        const user = findUserByEmail(email);
        if (!user) {
            logger.warn('Login failed - user not found', { email });
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) {
            logger.warn('Login failed - invalid password', { email });
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = generateToken(user);
        logger.info('Login successful', { email, userId: user.id, role: user.role });

        res.json({
            success: true,
            token,
            user: { id: user.id, email: user.email, role: user.role }
        });
    } catch (error) {
        logger.error('Login error', { error: error.message });
        res.status(500).json({ error: error.message });
    }
});

// Register
app.post('/auth/register', async (req, res) => {
    try {
        const { email, password, role = 'user' } = req.body;

        if (findUserByEmail(email)) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        const data = readData();
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = {
            id: data.nextId++,
            email,
            password: hashedPassword,
            role
        };
        data.users.push(newUser);
        writeData(data);

        const token = generateToken(newUser);

        res.status(201).json({
            success: true,
            token,
            user: { id: newUser.id, email: newUser.email, role: newUser.role }
        });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// ==================== MIDDLEWARE ====================

// Verify token middleware
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'No token provided' });

    const token = authHeader.split(' ')[1];

    try {
        // Check if token is blacklisted
        if (isTokenBlacklisted(token)) {
            return res.status(401).json({ error: 'Token revoked' });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-jwt-key');

        // Check if user still exists
        const user = findUserById(decoded.id);
        if (!user) return res.status(401).json({ error: 'User not found' });

        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

// ==================== SERVICE-TO-SERVICE AUTH ====================

// Internal service authentication (for service-to-service calls)
const serviceAuth = (req, res, next) => {
    const serviceToken = req.headers['x-service-token'];

    if (serviceToken !== (process.env.INTERNAL_SERVICE_SECRET || 'internal-secret-key')) {
        return res.status(403).json({ error: 'Unauthorized service' });
    }

    next();
};

// Endpoint for services to validate tokens
app.post('/auth/validate', serviceAuth, (req, res) => {
    const { token } = req.body;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-jwt-key');

        // Check if token is blacklisted
        if (isTokenBlacklisted(token)) {
            return res.json({ valid: false, reason: 'revoked' });
        }

        res.json({
            valid: true,
            user: decoded
        });
    } catch (error) {
        res.json({ valid: false, reason: error.message });
    }
});

// Logout (blacklist token)
app.post('/auth/logout', verifyToken, (req, res) => {
    const token = req.headers.authorization.split(' ')[1];
    // blacklistToken(token);

    res.json({ success: true, message: 'Logged out' });
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'auth-service' });
});

// List users (for debugging)
app.get('/auth/users', (req, res) => {
    const data = readData();
    res.json({
        users: data.users.map(u => ({ id: u.id, email: u.email, role: u.role }))
    });
});

// Start server
const PORT = process.env.PORT || 3005;
app.listen(PORT, () => {
    logger.info(`Auth service running on port ${PORT}`);
    logger.info('Pre-seeded users: admin@example.com, user@example.com (password: password123)');
});
