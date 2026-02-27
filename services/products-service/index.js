const express = require('express');
const fs = require('fs');
const path = require('path');
const { createLogger, requestLogger } = require('common-logger');

const app = express();
const logger = createLogger('products-service');

app.use(express.json());
app.use(requestLogger(logger));

// ==================== JSON FILE DATABASE ====================

const DATA_FILE = path.join(__dirname, 'data', 'products.json');

// Read data from JSON file
const readData = () => {
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return { products: [], nextId: 1 };
    }
};

// Write data to JSON file
const writeData = (data) => {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

const verifyInternalAuth = (req, res, next) => {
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
    res.json({ status: 'healthy', service: 'products-service' });
});

app.use(verifyInternalAuth);

// Public endpoints (but still require auth)
app.get('/products', (req, res) => {
    const data = readData();
    res.json({
        products: data.products
    });
});

app.get('/products/:id', (req, res) => {
    const data = readData();
    const product = data.products.find(p => p.id === parseInt(req.params.id));
    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
});

// Protected endpoints - Admin only
app.post('/products', (req, res) => {
    if (req.user.role !== 'admin') {
        logger.warn('Unauthorized product creation attempt', { userId: req.user.id });
        return res.status(403).json({ error: 'Admin only' });
    }
    
    const data = readData();
    const newProduct = {
        id: data.nextId++,
        ...req.body,
        createdAt: new Date().toISOString()
    };
    data.products.push(newProduct);
    writeData(data);
    
    logger.info('Product created', { productId: newProduct.id, name: newProduct.name });
    res.status(201).json({ message: 'Product created', product: newProduct });
});

app.put('/products/:id', (req, res) => {
    if (req.user.role !== 'admin') {
        logger.warn('Unauthorized product update attempt', { userId: req.user.id, productId: req.params.id });
        return res.status(403).json({ error: 'Admin only' });
    }
    
    const data = readData();
    const index = data.products.findIndex(p => p.id === parseInt(req.params.id));
    if (index === -1) {
        return res.status(404).json({ error: 'Product not found' });
    }
    
    data.products[index] = { ...data.products[index], ...req.body, updatedAt: new Date().toISOString() };
    writeData(data);
    logger.info('Product updated', { productId: req.params.id });
    res.json({ message: 'Product updated', product: data.products[index] });
});

app.delete('/products/:id', (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin only' });
    }
    
    const data = readData();
    const index = data.products.findIndex(p => p.id === parseInt(req.params.id));
    if (index === -1) {
        return res.status(404).json({ error: 'Product not found' });
    }
    
    data.products.splice(index, 1);
    writeData(data);
    res.json({ message: `Product ${req.params.id} deleted` });
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
    logger.info(`Products service running on port ${PORT}`);
    logger.info('Data file', { path: DATA_FILE });
});
