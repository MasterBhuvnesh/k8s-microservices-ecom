import { useState, useEffect } from 'react';
import { getOrders, getProducts, createOrder } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Plus } from 'lucide-react';

export default function OrdersPage() {
    const [orders, setOrders] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [creating, setCreating] = useState(false);
    const [formData, setFormData] = useState({ product: '', quantity: 1, price: '' });
    const [createError, setCreateError] = useState('');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [ordersRes, productsRes] = await Promise.all([getOrders(), getProducts()]);
            setOrders(ordersRes.data.orders || []);
            setProducts(productsRes.data.products || []);
        } catch (err) {
            setError('Failed to load orders');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateOrder = async (e) => {
        e.preventDefault();
        setCreateError('');
        setCreating(true);
        try {
            await createOrder({
                product: formData.product,
                quantity: parseInt(formData.quantity),
                price: parseFloat(formData.price),
            });
            setDialogOpen(false);
            setFormData({ product: '', quantity: 1, price: '' });
            setLoading(true);
            await fetchData();
        } catch (err) {
            setCreateError(err.response?.data?.error || 'Failed to create order');
        } finally {
            setCreating(false);
        }
    };

    const selectProduct = (p) => {
        setFormData({ product: p.name, quantity: 1, price: p.price });
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between gap-4 sm:items-center">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Orders</h2>
                    <p className="text-muted-foreground">Recent transactions and orders</p>
                </div>

                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            New Order
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>Create Order</DialogTitle>
                            <DialogDescription>
                                Submit a new order manually here.
                            </DialogDescription>
                        </DialogHeader>

                        {products.length > 0 && (
                            <div className="mb-4">
                                <Label className="text-xs text-muted-foreground mb-2 block">Quick Select Product</Label>
                                <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
                                    {products.map((p) => (
                                        <Badge
                                            key={p.id}
                                            variant={formData.product === p.name ? "default" : "outline"}
                                            className="cursor-pointer"
                                            onClick={() => selectProduct(p)}
                                        >
                                            {p.name}
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        <form onSubmit={handleCreateOrder} className="space-y-4">
                            {createError && (
                                <div className="text-sm text-destructive font-medium border border-destructive/20 p-2 rounded bg-destructive/10">
                                    {createError}
                                </div>
                            )}
                            <div className="space-y-2">
                                <Label htmlFor="product">Product Name</Label>
                                <Input
                                    id="product"
                                    value={formData.product}
                                    onChange={(e) => setFormData({ ...formData, product: e.target.value })}
                                    placeholder="e.g. Test Product"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="quantity">Quantity</Label>
                                    <Input
                                        id="quantity"
                                        type="number"
                                        min="1"
                                        value={formData.quantity}
                                        onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="price">Price ($)</Label>
                                    <Input
                                        id="price"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={formData.price}
                                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>
                            <Button type="submit" className="w-full" disabled={creating}>
                                {creating ? "Saving..." : "Create Order"}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {error && (
                <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                    {error}
                </div>
            )}

            <div className="border rounded-md">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[100px]">Order ID</TableHead>
                            <TableHead>Product</TableHead>
                            <TableHead>Quantity</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                                    Loading orders...
                                </TableCell>
                            </TableRow>
                        ) : orders.length > 0 ? (
                            orders.map((order) => (
                                <TableRow key={order.id}>
                                    <TableCell className="font-medium text-xs font-mono">{order.id}</TableCell>
                                    <TableCell>{order.product}</TableCell>
                                    <TableCell>{order.quantity}</TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}
                                    </TableCell>
                                    <TableCell className="text-right font-medium">
                                        ${order.price?.toLocaleString()}
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-10 bg-muted/10">
                                    <span className="text-muted-foreground">No orders found.</span>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
