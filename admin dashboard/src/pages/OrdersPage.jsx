import { useState, useEffect } from 'react';
import { getOrders, deleteOrder } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Trash2 } from 'lucide-react';

export default function OrdersPage() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            const res = await getOrders();
            setOrders(res.data.orders || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm(`Are you sure you want to delete order #${id}? This action cannot be undone.`)) return;
        try {
            await deleteOrder(id);
            await fetchOrders();
        } catch (err) {
            alert("Failed to delete order");
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">Orders</h2>
                <p className="text-muted-foreground">Review and manage platform orders</p>
            </div>

            <div className="bg-card border rounded-md">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[80px]">Order ID</TableHead>
                            <TableHead>User ID</TableHead>
                            <TableHead>Product</TableHead>
                            <TableHead>Qty</TableHead>
                            <TableHead>Total Amount</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                                    Loading orders...
                                </TableCell>
                            </TableRow>
                        ) : orders.length > 0 ? (
                            // Display orders sorted by newest first
                            [...orders].reverse().map((order) => (
                                <TableRow key={order.id}>
                                    <TableCell className="font-medium text-xs font-mono">
                                        <Badge variant="outline">{order.id}</Badge>
                                    </TableCell>
                                    <TableCell className="text-xs text-muted-foreground font-mono">
                                        User: {order.userId}
                                    </TableCell>
                                    <TableCell className="font-medium">{order.product}</TableCell>
                                    <TableCell>{order.quantity}</TableCell>
                                    <TableCell className="font-medium">
                                        ${(order.price * (order.quantity || 1)).toLocaleString()}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground text-sm">
                                        {order.createdAt ? new Date(order.createdAt).toLocaleString() : '—'}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 w-8"
                                            onClick={() => handleDelete(order.id)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-10 text-muted-foreground bg-muted/10">
                                    No orders found across the platform.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
