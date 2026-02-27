// gateway.js - Simple API Gateway
const express = require('express');
const axios = require('axios');
const { createLogger, requestLogger, errorLogger } = require('common-logger');

const app = express();
const logger = createLogger('gateway');

app.use(express.json());
app.use(requestLogger(logger));

// Service registry (where services live)
const services = {
    auth: process.env.AUTH_SERVICE_URL || 'http://localhost:3005',
    orders: process.env.ORDERS_SERVICE_URL || 'http://localhost:3001',
    products: process.env.PRODUCTS_SERVICE_URL || 'http://localhost:3002'
};

// In-memory rate limiting store
const rateLimitStore = new Map();

// Rate limit configuration
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX = 100; // max requests per window

// Get request count for rate limiting
const getRequestCount = (clientIp) => {
    const now = Date.now();
    const clientData = rateLimitStore.get(clientIp);
    
    if (!clientData || now - clientData.windowStart > RATE_LIMIT_WINDOW) {
        rateLimitStore.set(clientIp, { count: 1, windowStart: now });
        return 1;
    }
    
    clientData.count++;
    return clientData.count;
};

// ==================== AUTH ROUTES (proxy to auth service) ====================

// Login
app.post('/auth/login', async (req, res) => {
    try {
        logger.debug('Login attempt', { email: req.body.email });
        const response = await axios.post(`${services.auth}/auth/login`, req.body);
        logger.info('Login successful', { email: req.body.email });
        res.json(response.data);
    } catch (error) {
        if (error.response) {
            logger.warn('Login failed', { email: req.body.email, status: error.response.status });
            res.status(error.response.status).json(error.response.data);
        } else {
            logger.error('Auth service unavailable', { error: error.message });
            res.status(500).json({ error: 'Auth service unavailable' });
        }
    }
});

// Register
app.post('/auth/register', async (req, res) => {
    try {
        const response = await axios.post(`${services.auth}/auth/register`, req.body);
        res.status(201).json(response.data);
    } catch (error) {
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: 'Auth service unavailable' });
        }
    }
});

// Logout
app.post('/auth/logout', async (req, res) => {
    try {
        const response = await axios.post(`${services.auth}/auth/logout`, {}, {
            headers: { Authorization: req.headers.authorization }
        });
        res.json(response.data);
    } catch (error) {
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: 'Auth service unavailable' });
        }
    }
});

// List users (debug)
app.get('/auth/users', async (req, res) => {
    try {
        const response = await axios.get(`${services.auth}/auth/users`);
        res.json(response.data);
    } catch (error) {
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: 'Auth service unavailable' });
        }
    }
});

// ==================== PROTECTED API ROUTES ====================

// 1. ROUTING: All requests come here first
app.all('/api/:service/*', async (req, res) => {
    const serviceName = req.params.service;
    const serviceUrl = services[serviceName];
    
    if (!serviceUrl) {
        return res.status(404).json({ error: 'Service not found' });
    }

    try {
        // 2. AUTHENTICATION: Check if user is logged in
        const token = req.headers.authorization;
        if (!token) {
            return res.status(401).json({ error: 'No token provided' });
        }

        // 3. Verify token with auth service
        const authCheck = await axios.post(`${services.auth}/auth/validate`, {
            token: token.split(' ')[1]
        }, {
            headers: { 'X-Service-Token': process.env.INTERNAL_SERVICE_SECRET || 'internal-secret-key' }
        });

        if (!authCheck.data.valid) {
            return res.status(401).json({ error: 'Invalid token', reason: authCheck.data.reason });
        }

        // 4. RATE LIMITING: Check request count
        const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
        const requestCount = getRequestCount(clientIp);
        if (requestCount > RATE_LIMIT_MAX) {
            return res.status(429).json({ error: 'Too many requests' });
        }

        // 5. FORWARD to actual service
        const targetPath = req.originalUrl.replace(`/api/${serviceName}`, '') || '/';
        const response = await axios({
            method: req.method,
            url: `${serviceUrl}${targetPath}`,
            data: req.body,
            params: req.query,
            headers: {
                'Content-Type': 'application/json',
                'X-User-Id': authCheck.data.user.id,
                'X-User-Role': authCheck.data.user.role,
                'X-User-Email': authCheck.data.user.email
            }
        });

        // 6. RESPONSE: Send back to client
        res.status(response.status).json(response.data);
        
    } catch (error) {
        if (error.response) {
            res.status(error.response.status).json(error.response.data);
        } else {
            res.status(500).json({ error: 'Service unavailable', details: error.message });
        }
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        service: 'gateway',
        services: Object.keys(services)
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    logger.info(`API Gateway running on port ${PORT}`);
    logger.info('Available services', { services: Object.keys(services) });
    logger.info('Routes: POST /auth/login, POST /auth/register, POST /auth/logout, GET /auth/users, ALL /api/:service/*');
});
