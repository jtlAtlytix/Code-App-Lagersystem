import { useMemo } from "react";
import { useAppStore } from "@/store";
import { calculateProjectedInventory, calculateKPIs, generateAlertsForProduct } from "@/utils/calculations";
import { formatCurrency, formatNumber } from "@/utils/format";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Package, TrendingUp, DollarSign, Clock, CheckCircle, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/warehouse-hero.jpg";

export default function Dashboard() {
  const { products, inboundOrders, productionPlans, config } = useAppStore();

  const { projections, alerts, kpis } = useMemo(() => {
    const projectionMap = new Map();
    const allAlerts = [];

    // Calculate projections and alerts for all products
    products.forEach(product => {
      if (!product.active) return;

      const projection = calculateProjectedInventory(
        product,
        inboundOrders,
        productionPlans,
        config.forecastSettings.method,
        config.alertSettings.lookAheadDays
      );

      projectionMap.set(product.id, projection);

      const productAlerts = generateAlertsForProduct(
        product,
        projection,
        config.alertSettings
      );

      allAlerts.push(...productAlerts);
    });

    const kpis = calculateKPIs(products, projectionMap);

    return {
      projections: projectionMap,
      alerts: allAlerts,
      kpis,
    };
  }, [products, inboundOrders, productionPlans, config]);

  const criticalAlerts = alerts.filter(a => a.severity === 'critical');
  const highAlerts = alerts.filter(a => a.severity === 'high');

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-lg bg-gradient-to-r from-primary to-primary-hover text-primary-foreground">
        <div className="absolute inset-0 bg-black/20" />
        <div className="relative z-10 px-6 py-8 md:px-8 md:py-12">
          <div className="grid gap-6 md:grid-cols-2 md:items-center">
            <div>
              <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                Lager Notifikationssystem
              </h1>
              <p className="mt-2 text-lg text-primary-foreground/90">
                Intelligent lagerstyring med automatiske alerts og indkøbsforslag
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/lager">
                  <Button variant="secondary" size="sm">
                    Se Lager
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/alerts">
                  <Button variant="outline" size="sm" className="text-primary-foreground border-primary-foreground hover:bg-primary-foreground hover:text-primary">
                    Se Alerts
                  </Button>
                </Link>
              </div>
            </div>
            <div className="hidden md:block">
              <img 
                src={heroImage} 
                alt="Warehouse Management Dashboard" 
                className="rounded-lg shadow-lg opacity-90"
              />
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold tracking-tight">Oversigt</h2>
        <p className="text-muted-foreground">
          Nøgletal og vigtige advarsler for dit lager
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aktive Produkter</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatNumber(kpis.totalProducts)}</div>
            <p className="text-xs text-muted-foreground">
              Total antal aktive produkter
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kritiske Produkter</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {formatNumber(kpis.criticalProducts)}
            </div>
            <p className="text-xs text-muted-foreground">
              Under sikkerhedslager
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Lagerværdi</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(kpis.totalInventoryValue)}
            </div>
            <p className="text-xs text-muted-foreground">
              Samlet værdi af beholdning
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Forventede Stockouts</CardTitle>
            <Clock className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">
              {formatNumber(kpis.projectedStockouts)}
            </div>
            <p className="text-xs text-muted-foreground">
              Næste 30 dage
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Overview */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Kritiske Advarsler
            </CardTitle>
            <CardDescription>
              Produkter der kræver øjeblikkelig handling
            </CardDescription>
          </CardHeader>
          <CardContent>
            {criticalAlerts.length === 0 ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle className="h-4 w-4 text-success" />
                Ingen kritiske advarsler
              </div>
            ) : (
              <div className="space-y-2">
                {criticalAlerts.slice(0, 5).map((alert) => {
                  const product = products.find(p => p.id === alert.productId);
                  return (
                    <div key={alert.id} className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">{product?.name}</p>
                        <p className="text-xs text-muted-foreground">{alert.message}</p>
                      </div>
                      <Badge variant="destructive">Kritisk</Badge>
                    </div>
                  );
                })}
                {criticalAlerts.length > 5 && (
                  <p className="text-xs text-muted-foreground">
                    +{criticalAlerts.length - 5} flere advarsler
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-warning" />
              Vigtige Advarsler
            </CardTitle>
            <CardDescription>
              Produkter der bør genbestilles snart
            </CardDescription>
          </CardHeader>
          <CardContent>
            {highAlerts.length === 0 ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <CheckCircle className="h-4 w-4 text-success" />
                Ingen vigtige advarsler
              </div>
            ) : (
              <div className="space-y-2">
                {highAlerts.slice(0, 5).map((alert) => {
                  const product = products.find(p => p.id === alert.productId);
                  return (
                    <div key={alert.id} className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">{product?.name}</p>
                        <p className="text-xs text-muted-foreground">{alert.message}</p>
                      </div>
                      <Badge variant="secondary">Vigtigt</Badge>
                    </div>
                  );
                })}
                {highAlerts.length > 5 && (
                  <p className="text-xs text-muted-foreground">
                    +{highAlerts.length - 5} flere advarsler
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Hurtige Handlinger</CardTitle>
          <CardDescription>
            Almindelige opgaver og genveje
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link to="/alerts" className="block">
              <div className="rounded-lg border p-4 hover:bg-accent/50 cursor-pointer transition-colors">
                <h3 className="font-medium">Vis Alle Alerts</h3>
                <p className="text-sm text-muted-foreground">Se alle aktive advarsler</p>
              </div>
            </Link>
            <Link to="/indkoeb" className="block">
              <div className="rounded-lg border p-4 hover:bg-accent/50 cursor-pointer transition-colors">
                <h3 className="font-medium">Foreslå Indkøb</h3>
                <p className="text-sm text-muted-foreground">Generer indkøbsforslag</p>
              </div>
            </Link>
            <Link to="/godkendelser" className="block">
              <div className="rounded-lg border p-4 hover:bg-accent/50 cursor-pointer transition-colors">
                <h3 className="font-medium">Godkendelser</h3>
                <p className="text-sm text-muted-foreground">Se ventende godkendelser</p>
              </div>
            </Link>
            <Link to="/data" className="block">
              <div className="rounded-lg border p-4 hover:bg-accent/50 cursor-pointer transition-colors">
                <h3 className="font-medium">Eksporter Data</h3>
                <p className="text-sm text-muted-foreground">Download rapporter</p>
              </div>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}