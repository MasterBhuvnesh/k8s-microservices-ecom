import axios from 'axios';

const api = axios.create({
    baseURL: '/',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add auth token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('adminToken');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor to handle global errors (e.g., token expiration)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 || error.response?.status === 403) {
            localStorage.removeItem('adminToken');
            // Only redirect if not already on the login page
            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

// Auth Service
export const login = (email, password) => api.post('/auth/login', { email, password });
export const logout = () => api.post('/auth/logout');

// Products Service
export const getProducts = () => api.get('/api/products/products');
export const getProduct = (id) => api.get(`/api/products/products/${id}`);
export const createProduct = (data) => api.post('/api/products/products', data);
export const updateProduct = (id, data) => api.put(`/api/products/products/${id}`, data);
export const deleteProduct = (id) => api.delete(`/api/products/products/${id}`);

// Orders Service
export const getOrders = () => api.get('/api/orders/orders');
export const getOrder = (id) => api.get(`/api/orders/orders/${id}`);
export const deleteOrder = (id) => api.delete(`/api/orders/orders/${id}`);

export default api;
