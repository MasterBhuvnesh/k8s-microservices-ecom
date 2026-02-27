import { createContext, useContext, useState, useEffect } from 'react';
import { login as loginApi, logout as logoutApi } from '@/lib/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check for existing token and decode it
        const token = localStorage.getItem('adminToken');
        if (token) {
            try {
                const payload = JSON.parse(atob(token.split('.')[1]));

                // Ensure the user actually has the admin role before hydrating the session
                if (payload.role !== 'admin') {
                    console.warn('Non-admin user attempted to access admin dashboard');
                    localStorage.removeItem('adminToken');
                    setUser(null);
                } else {
                    setUser({
                        id: payload.id,
                        email: payload.email,
                        role: payload.role,
                    });
                }
            } catch (err) {
                console.error('Failed to parse token', err);
                localStorage.removeItem('adminToken');
            }
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        try {
            const res = await loginApi(email, password);
            const token = res.data.token;

            // Decode the token locally to check role immediately
            const payload = JSON.parse(atob(token.split('.')[1]));

            if (payload.role !== 'admin') {
                throw new Error('Access denied. Administrator privileges required.');
            }

            localStorage.setItem('adminToken', token);
            setUser({
                id: payload.id,
                email: payload.email,
                role: payload.role,
            });
            return res.data;
        } catch (err) {
            // Re-throw appropriate error
            if (err.response?.data?.error) {
                throw new Error(err.response.data.error);
            }
            throw err;
        }
    };

    const logout = async () => {
        try {
            await logoutApi();
        } catch (err) {
            console.error('Logout API failed', err);
        } finally {
            localStorage.removeItem('adminToken');
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
