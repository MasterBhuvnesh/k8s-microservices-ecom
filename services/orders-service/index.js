const express = require('express');
const fs = require('fs');
const path = require('path');
const { createLogger, requestLogger } = require('common-logger');

const app = express();
const logger = createLogger('orders-service');

app.use(express.json());
app.use(requestLogger(logger));

// ==================== JSON FILE DATABASE ====================

const DATA_FILE = path.join(__dirname, 'data', 'orders.json');

// Read data from JSON file
const readData = () => {
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return { orders: [], nextId: 1 };
    }
};

// Write data to JSON file
const writeData = (data) => {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

// Middleware to verify token came through auth service
const verifyInternalAuth = (req, res, next) => {
    // Headers set by auth service
    const userId = req.headers['x-user-id'];
    const userRole = req.headers['x-user-role'];
    
    if (!userId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    
    req.user = { id: userId, role: userRole };
    next();
};

// Health check (before auth middleware)
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'orders-service' });
});

// All routes protected - requests must go through auth service
app.use(verifyInternalAuth);

// Order endpoints
app.get('/orders', (req, res) => {
    const data = readData();
    res.json({ 
        message: 'Orders fetched',
        user: req.user,
        orders: data.orders
    });
});

app.get('/orders/:id', (req, res) => {
    const data = readData();
    const order = data.orders.find(o => o.id === parseInt(req.params.id));
    if (!order) {
        return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ order });
});

app.post('/orders', (req, res) => {
    const data = readData();
    const newOrder = {
        id: data.nextId++,
        ...req.body,
        userId: req.user.id,
        createdAt: new Date().toISOString()
    };
    data.orders.push(newOrder);
    writeData(data);
    
    logger.info('Order created', { orderId: newOrder.id, userId: req.user.id });
    
    res.status(201).json({ 
        message: 'Order created',
        user: req.user,
        order: newOrder
    });
});

// Admin only endpoint
app.delete('/orders/:id', (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin only' });
    }
    
    const data = readData();
    const index = data.orders.findIndex(o => o.id === parseInt(req.params.id));
    if (index === -1) {
        return res.status(404).json({ error: 'Order not found' });
    }
    
    data.orders.splice(index, 1);
    writeData(data);
    res.json({ message: `Order ${req.params.id} deleted` });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    logger.info(`Orders service running on port ${PORT}`);
    logger.info('Data file', { path: DATA_FILE });
});

