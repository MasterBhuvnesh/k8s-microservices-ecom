import axios from 'axios';

const api = axios.create({
    baseURL: '',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add auth token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle auth errors globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Auth
export const loginUser = (email, password) =>
    api.post('/auth/login', { email, password });

export const registerUser = (email, password) =>
    api.post('/auth/register', { email, password });

export const logoutUser = () =>
    api.post('/auth/logout');

// Products
export const getProducts = () =>
    api.get('/api/products/products');

export const getProduct = (id) =>
    api.get(`/api/products/products/${id}`);

// Orders
export const getOrders = () =>
    api.get('/api/orders/orders');

export const getOrder = (id) =>
    api.get(`/api/orders/orders/${id}`);

export const createOrder = (orderData) =>
    api.post('/api/orders/orders', orderData);

export default api;
