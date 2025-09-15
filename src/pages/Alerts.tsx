import { useState, useMemo } from 'react';
import { useAppStore } from '@/store';
import { calculateProjectedInventory, generateAlertsForProduct } from '@/utils/calculations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertTriangle, CheckCircle, Search, Filter } from 'lucide-react';
import { Alert } from '@/types';
import { formatDate } from '@/utils/format';

export default function Alerts() {
  const { products, inboundOrders, productionPlans, config } = useAppStore();
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [selectedAlerts, setSelectedAlerts] = useState<Set<string>>(new Set());
  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<Set<string>>(new Set());

  // Generate all alerts
  const allAlerts = useMemo(() => {
    const alerts: Alert[] = [];
    
    products.forEach(product => {
      const projection = calculateProjectedInventory(
        product,
        inboundOrders,
        productionPlans,
        config.forecastSettings.method,
        config.alertSettings.lookAheadDays
      );
      
      const productAlerts = generateAlertsForProduct(product, projection, config.alertSettings);
      alerts.push(...productAlerts);
    });
    
    return alerts;
  }, [products, inboundOrders, productionPlans, config]);

  // Filter alerts
  const filteredAlerts = useMemo(() => {
    return allAlerts.filter(alert => {
      const acknowledged = acknowledgedAlerts.has(alert.id);
      const product = products.find(p => p.id === alert.productId);
      
      const matchesSearch = !search || 
        product?.name.toLowerCase().includes(search.toLowerCase()) ||
        product?.sku.toLowerCase().includes(search.toLowerCase()) ||
        alert.message.toLowerCase().includes(search.toLowerCase());
      
      const matchesSeverity = severityFilter === 'all' || alert.severity === severityFilter;
      
      return matchesSearch && matchesSeverity && !acknowledged;
    });
  }, [allAlerts, search, severityFilter, acknowledgedAlerts, products]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedAlerts(new Set(filteredAlerts.map(a => a.id)));
    } else {
      setSelectedAlerts(new Set());
    }
  };

  const handleSelectAlert = (alertId: string, checked: boolean) => {
    const newSelected = new Set(selectedAlerts);
    if (checked) {
      newSelected.add(alertId);
    } else {
      newSelected.delete(alertId);
    }
    setSelectedAlerts(newSelected);
  };

  const handleBulkAcknowledge = () => {
    const newAcknowledged = new Set(acknowledgedAlerts);
    selectedAlerts.forEach(id => newAcknowledged.add(id));
    setAcknowledgedAlerts(newAcknowledged);
    setSelectedAlerts(new Set());
  };

  const getSeverityColor = (severity: Alert['severity']) => {
    switch (severity) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'secondary';
    }
  };

  const getSeverityIcon = (severity: Alert['severity']) => {
    return severity === 'critical' || severity === 'high' ? AlertTriangle : CheckCircle;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Advarsler</h1>
        <p className="text-muted-foreground">
          Oversigt over alle advarsler og notifikationer
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtrer advarsler
          </CardTitle>
        </CardHeader>
        <CardContent className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Søg efter produkt eller besked..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Vælg alvorlighed" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alle</SelectItem>
              <SelectItem value="critical">Kritisk</SelectItem>
              <SelectItem value="high">Høj</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Lav</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Bulk Actions */}
      {selectedAlerts.size > 0 && (
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <span className="text-sm text-muted-foreground">
              {selectedAlerts.size} advarsler valgt
            </span>
            <Button onClick={handleBulkAcknowledge} size="sm">
              Markér som set
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Alerts List */}
      <div className="space-y-4">
        {filteredAlerts.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <CheckCircle className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {allAlerts.length === acknowledgedAlerts.size 
                  ? "Alle advarsler er håndteret" 
                  : "Ingen advarsler matcher dine filtre"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="select-all"
                    checked={selectedAlerts.size === filteredAlerts.length}
                    onCheckedChange={handleSelectAll}
                  />
                  <label htmlFor="select-all" className="text-sm font-medium">
                    Vælg alle ({filteredAlerts.length})
                  </label>
                </div>
              </CardContent>
            </Card>
            
            {filteredAlerts.map(alert => {
              const product = products.find(p => p.id === alert.productId);
              const SeverityIcon = getSeverityIcon(alert.severity);
              
              return (
                <Card key={alert.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <Checkbox
                        id={alert.id}
                        checked={selectedAlerts.has(alert.id)}
                        onCheckedChange={(checked) => handleSelectAlert(alert.id, !!checked)}
                      />
                      
                      <div className="flex-shrink-0">
                        <SeverityIcon className="h-5 w-5 text-destructive" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-medium text-sm">
                              {product?.name} ({product?.sku})
                            </h3>
                            <p className="text-sm text-muted-foreground mt-1">
                              {alert.message}
                            </p>
                            <p className="text-xs text-muted-foreground mt-2">
                              {formatDate(alert.createdAt)}
                            </p>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Badge variant={getSeverityColor(alert.severity)}>
                              {alert.severity === 'critical' && 'Kritisk'}
                              {alert.severity === 'high' && 'Høj'}
                              {alert.severity === 'medium' && 'Medium'}
                              {alert.severity === 'low' && 'Lav'}
                            </Badge>
                            <Badge variant="outline">
                              {product?.category}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}