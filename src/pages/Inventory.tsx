import { useMemo, useState } from "react";
import { useAppStore } from "@/store";
import { calculateProjectedInventory } from "@/utils/calculations";
import { formatNumber, formatCurrency } from "@/utils/format";
import { StatusBadge } from "@/components/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Search, Package, Filter } from "lucide-react";

export default function Inventory() {
  const { products, inboundOrders, productionPlans, config } = useAppStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const { processedProducts, categories } = useMemo(() => {
    const projectionMap = new Map();
    const categorySet = new Set<string>();

    const processed = products
      .filter(product => product.active)
      .map(product => {
        categorySet.add(product.category);
        
        const projection = calculateProjectedInventory(
          product,
          inboundOrders,
          productionPlans,
          config.forecastSettings.method,
          config.alertSettings.lookAheadDays
        );

        return {
          ...product,
          projection,
        };
      })
      .filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            product.supplier.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
        
        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        // Sort by status priority: critical > low > optimal > excess
        const statusPriority = { critical: 0, low: 1, optimal: 2, excess: 3 };
        return statusPriority[a.projection.status] - statusPriority[b.projection.status];
      });

    return {
      processedProducts: processed,
      categories: Array.from(categorySet).sort(),
    };
  }, [products, inboundOrders, productionPlans, config, searchTerm, selectedCategory]);

  const statusCounts = useMemo(() => {
    const counts = { optimal: 0, low: 0, critical: 0, excess: 0 };
    processedProducts.forEach(product => {
      counts[product.projection.status]++;
    });
    return counts;
  }, [processedProducts]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Lager</h1>
        <p className="text-muted-foreground">
          Oversigt over alle produkter og beholdningstal
        </p>
      </div>

      {/* Status Overview */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Optimal</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">
              {formatNumber(statusCounts.optimal)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Lav Beholdning</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">
              {formatNumber(statusCounts.low)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Kritisk</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {formatNumber(statusCounts.critical)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Overskud</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-muted-foreground">
              {formatNumber(statusCounts.excess)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Produkter ({processedProducts.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Søg efter produktnavn, SKU eller leverandør..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={selectedCategory === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("all")}
              >
                Alle
              </Button>
              {categories.map(category => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </Button>
              ))}
            </div>
          </div>

          {/* Product Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produkt</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Tilgængelig</TableHead>
                  <TableHead className="text-right">Forventet</TableHead>
                  <TableHead className="text-right">Genbestillingspunkt</TableHead>
                  <TableHead className="text-right">Dage tilbage</TableHead>
                  <TableHead className="text-right">Værdi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {processedProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{product.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {product.sku} • {product.supplier}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={product.projection.status} />
                    </TableCell>
                    <TableCell className="text-right number-dk">
                      {formatNumber(product.projection.availableQty)} {product.unit}
                    </TableCell>
                    <TableCell className="text-right number-dk">
                      {formatNumber(product.projection.projectedQty)} {product.unit}
                    </TableCell>
                    <TableCell className="text-right number-dk">
                      {formatNumber(product.reorderPoint)} {product.unit}
                    </TableCell>
                    <TableCell className="text-right number-dk">
                      {formatNumber(product.projection.daysOfStock, 1)}
                    </TableCell>
                    <TableCell className="text-right number-dk">
                      {formatCurrency(product.projection.availableQty * product.cost)}
                    </TableCell>
                  </TableRow>
                ))}
                {processedProducts.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Ingen produkter fundet med de valgte filtre
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}