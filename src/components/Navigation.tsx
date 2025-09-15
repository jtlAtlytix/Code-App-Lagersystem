import { NavLink } from "react-router-dom";
import { 
  BarChart3, 
  Package, 
  AlertTriangle, 
  ShoppingCart, 
  CheckCircle, 
  Settings, 
  Database,
  Warehouse
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const navigationItems = [
  { 
    name: "Dashboard", 
    href: "/", 
    icon: BarChart3,
    description: "Oversigt og KPIer"
  },
  { 
    name: "Lager", 
    href: "/lager", 
    icon: Package,
    description: "Beholdningsoversigt"
  },
  { 
    name: "Alerts", 
    href: "/alerts", 
    icon: AlertTriangle,
    description: "Advarsler og notifikationer"
  },
  { 
    name: "Indkøb", 
    href: "/indkoeb", 
    icon: ShoppingCart,
    description: "Indkøbsordrer og forslag"
  },
  { 
    name: "Godkendelser", 
    href: "/godkendelser", 
    icon: CheckCircle,
    description: "Ventende godkendelser"
  },
  { 
    name: "Konfiguration", 
    href: "/konfiguration", 
    icon: Settings,
    description: "Systemindstillinger"
  },
  { 
    name: "Data", 
    href: "/data", 
    icon: Database,
    description: "Import/Export"
  },
];

export function Navigation() {
  return (
    <header className="border-b bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/50">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Warehouse className="h-6 w-6 text-primary" />
              <h1 className="text-lg font-semibold text-foreground">
                Lager Notifikationssystem
              </h1>
            </div>
          </div>
          
          <nav className="hidden md:flex items-center space-x-1">
            {navigationItems.map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                end={item.href === "/"}
                className={({ isActive }) =>
                  cn(
                    "inline-flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                    "hover:bg-accent hover:text-accent-foreground",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  )
                }
              >
                <item.icon className="mr-2 h-4 w-4" />
                {item.name}
              </NavLink>
            ))}
          </nav>

          {/* Mobile menu - simplified for now */}
          <div className="md:hidden">
            <Button variant="ghost" size="sm">
              Menu
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}