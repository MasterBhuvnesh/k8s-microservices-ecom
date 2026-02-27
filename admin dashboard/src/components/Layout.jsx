import { useState } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { LayoutDashboard, Package, ShoppingCart, LogOut, Menu } from 'lucide-react';

const navItems = [
    { label: 'Dashboard', to: '/', icon: LayoutDashboard },
    { label: 'Products', to: '/products', icon: Package },
    { label: 'Orders', to: '/orders', icon: ShoppingCart },
];

function SidebarContent({ onNavigate }) {
    const location = useLocation();
    const { user, logout } = useAuth();

    return (
        <div className="flex flex-col h-full bg-card border-r">
            <div className="p-6">
                <h1 className="text-xl font-bold tracking-tight">System Admin</h1>
                <p className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">Control Panel</p>
            </div>

            <nav className="flex-1 px-4 py-2 space-y-1">
                {navItems.map(({ label, to, icon: Icon }) => {
                    const isActive = location.pathname === to;
                    return (
                        <Link
                            key={to}
                            to={to}
                            onClick={onNavigate}
                            className={`
                flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors
                ${isActive
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                }
              `}
                        >
                            <Icon size={18} />
                            {label}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t">
                <div className="mb-4">
                    <p className="text-sm font-semibold truncate px-2">{user?.email}</p>
                    <div className="flex items-center gap-2 mt-1 px-2">
                        <span className="w-2 h-2 rounded-full bg-green-500"></span>
                        <p className="text-xs text-muted-foreground uppercase">{user?.role}</p>
                    </div>
                </div>
                <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={logout}>
                    <LogOut size={16} className="mr-2" />
                    Terminate Session
                </Button>
            </div>
        </div>
    );
}

export default function Layout() {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className="min-h-screen flex bg-background">
            <aside className="hidden lg:flex w-64 flex-col fixed inset-y-0 z-30">
                <SidebarContent />
            </aside>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild className="lg:hidden">
                    <Button variant="outline" size="icon" className="fixed top-4 left-4 z-40 bg-card">
                        <Menu size={20} />
                    </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-64 p-0">
                    <SheetTitle className="sr-only">Navigation</SheetTitle>
                    <SidebarContent onNavigate={() => setMobileOpen(false)} />
                </SheetContent>
            </Sheet>

            <main className="flex-1 lg:ml-64 p-6 md:p-8">
                <div className="max-w-6xl mx-auto">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}
