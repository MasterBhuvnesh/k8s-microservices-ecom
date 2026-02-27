import { useState } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import {
    LayoutDashboard,
    Package,
    ShoppingCart,
    LogOut,
    Menu,
} from 'lucide-react';

const navItems = [
    { label: 'Dashboard', to: '/', icon: LayoutDashboard },
    { label: 'Products', to: '/products', icon: Package },
    { label: 'Orders', to: '/orders', icon: ShoppingCart },
];

function SidebarContent({ onNavigate }) {
    const location = useLocation();
    const { user, logout } = useAuth();

    return (
        <div className="flex flex-col h-full bg-white border-r">
            {/* Logo */}
            <div className="p-6">
                <h1 className="text-2xl font-semibold tracking-tight">AlphaStore</h1>
                <p className="text-sm text-muted-foreground">Admin Portal</p>
            </div>

            {/* Nav Links */}
            <nav className="flex-1 px-4 py-4 space-y-1">
                {navItems.map(({ label, to, icon: Icon }) => {
                    const isActive = location.pathname === to;
                    return (
                        <Link
                            key={to}
                            to={to}
                            onClick={onNavigate}
                            className={`
                flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors
                ${isActive
                                    ? 'bg-secondary text-secondary-foreground font-medium'
                                    : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                                }
              `}
                        >
                            <Icon size={18} />
                            {label}
                        </Link>
                    );
                })}
            </nav>

            {/* User Section */}
            <div className="p-4 border-t">
                <div className="mb-4 px-2">
                    <p className="text-sm font-medium">{user?.email}</p>
                    <p className="text-xs text-muted-foreground capitalize">{user?.role || 'user'}</p>
                </div>
                <Button
                    variant="outline"
                    className="w-full justify-start gap-2"
                    onClick={logout}
                >
                    <LogOut size={16} />
                    Sign Out
                </Button>
            </div>
        </div>
    );
}

export default function Layout() {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className="min-h-screen flex bg-background">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex w-64 flex-col fixed inset-y-0 z-30">
                <SidebarContent />
            </aside>

            {/* Mobile Sidebar */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild className="lg:hidden">
                    <Button
                        variant="outline"
                        size="icon"
                        className="fixed top-4 left-4 z-40 bg-white"
                    >
                        <Menu size={20} />
                    </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-64 p-0">
                    <SheetTitle className="sr-only">Navigation</SheetTitle>
                    <SidebarContent onNavigate={() => setMobileOpen(false)} />
                </SheetContent>
            </Sheet>

            {/* Main Content */}
            <main className="flex-1 lg:ml-64 min-h-screen">
                <div className="max-w-5xl mx-auto p-6 md:p-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}
