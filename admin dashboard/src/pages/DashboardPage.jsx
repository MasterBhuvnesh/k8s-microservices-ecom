import { useState, useEffect } from 'react';
import { getProducts, getOrders } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, ShoppingCart, Activity } from 'lucide-react';

export default function DashboardPage() {
    const [stats, setStats] = useState({ products: 0, orders: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [productsRes, ordersRes] = await Promise.all([
                    getProducts(),
                    getOrders(),
                ]);
                setStats({
                    products: productsRes.data.products?.length || 0,
                    orders: ordersRes.data.orders?.length || 0
                });
            } catch (err) {
                console.error('Failed to fetch stats:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">System Status</h2>
                <p className="text-muted-foreground mt-1">Platform overview and general statistics</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Products</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {loading ? '...' : stats.products}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Managed inventory items</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                        <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {loading ? '...' : stats.orders}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Processed transactions</p>
                    </CardContent>
                </Card>

                <Card className="bg-primary text-primary-foreground">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">System Health</CardTitle>
                        <Activity className="h-4 w-4 text-primary-foreground/70" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">Stable</div>
                        <p className="text-xs text-primary-foreground/70 mt-1">All microservices running</p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
