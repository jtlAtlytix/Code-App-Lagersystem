import { useState, useMemo } from 'react';
import { useAppStore } from '@/store';
import { calculateProjectedInventory } from '@/utils/calculations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ShoppingCart, FileDown, Plus, Package, CheckCircle } from 'lucide-react';
import { ApprovalRequest, OrderLine, Product } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';
import { useToast } from '@/hooks/use-toast';

interface PurchaseOrder extends ApprovalRequest {
  poNumber?: string;
  bcOrderId?: string;
}

export default function Purchasing() {
  const { 
    products, 
    inboundOrders, 
    productionPlans, 
    config, 
    approvalRequests, 
    addApprovalRequest 
  } = useAppStore();
  
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [approver, setApprover] = useState(config.approvalSettings.defaultApprover);
  const [note, setNote] = useState('');
  const { toast } = useToast();

  // Calculate suggestions for all products
  const productSuggestions = useMemo(() => {
    return products
      .filter(p => p.active)
      .map(product => {
        const projection = calculateProjectedInventory(
          product,
          inboundOrders,
          productionPlans,
          config.forecastSettings.method,
          config.alertSettings.lookAheadDays
        );

        const shortfall = Math.max(0, product.targetLevel - projection.projectedQty);
        const recommendedOrderQty = shortfall > 0 
          ? Math.max(
              product.minOrderQty,
              Math.ceil(shortfall / product.orderMultiple) * product.orderMultiple
            )
          : 0;

        return {
          product,
          projection,
          recommendedOrderQty,
          totalCost: recommendedOrderQty * product.cost,
          needsReorder: recommendedOrderQty > 0
        };
      })
      .filter(s => s.needsReorder)
      .sort((a, b) => {
        // Priority: critical -> low -> excess -> optimal
        const priorityMap = { critical: 0, low: 1, excess: 2, optimal: 3 };
        return priorityMap[a.projection.status] - priorityMap[b.projection.status];
      });
  }, [products, inboundOrders, productionPlans, config]);

  // Get purchase orders (approved requests)
  const purchaseOrders = useMemo(() => {
    return approvalRequests.filter(req => req.status === 'approved') as PurchaseOrder[];
  }, [approvalRequests]);

  const handleSelectProduct = (productId: string, selected: boolean) => {
    const newSelected = new Set(selectedProducts);
    if (selected) {
      newSelected.add(productId);
    } else {
      newSelected.delete(productId);
    }
    setSelectedProducts(newSelected);
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedProducts(new Set(productSuggestions.map(s => s.product.id)));
    } else {
      setSelectedProducts(new Set());
    }
  };

  const handleCreateOrder = async () => {
    if (selectedProducts.size === 0) return;

    const selectedSuggestions = productSuggestions.filter(s => 
      selectedProducts.has(s.product.id)
    );

    const orderLines: OrderLine[] = selectedSuggestions.map(suggestion => ({
      productId: suggestion.product.id,
      productName: suggestion.product.name,
      qty: suggestion.recommendedOrderQty,
      unitCost: suggestion.product.cost,
      totalCost: suggestion.totalCost,
      reason: `Genbestilling - forventet beholdning: ${suggestion.projection.projectedQty} ${suggestion.product.unit}`
    }));

    const totalAmount = orderLines.reduce((sum, line) => sum + line.totalCost, 0);

    const approvalRequest: ApprovalRequest = {
      id: `approval-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'purchase_order',
      title: `Indkøbsordre - ${orderLines.length} varer`,
      description: note || 'Automatisk genbestilling baseret på lagerstatus',
      totalAmount,
      currency: 'DKK',
      requestedBy: 'System',
      requestedAt: new Date().toISOString(),
      approver,
      status: 'pending',
      orderLines,
    };

    addApprovalRequest(approvalRequest);
    
    toast({
      title: "Ordre sendt til godkendelse",
      description: `${orderLines.length} varer til ${formatCurrency(totalAmount)} er sendt til godkendelse.`
    });

    setSelectedProducts(new Set());
    setNote('');
    setIsCreateOrderOpen(false);
  };

  const downloadPDF = (order: PurchaseOrder) => {
    // Simple PDF generation using print
    const printContent = `
      <html>
        <head>
          <title>Indkøbsordre ${order.poNumber || order.id}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 40px; }
            .header { text-align: center; margin-bottom: 30px; }
            .order-info { margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .total { font-weight: bold; background-color: #f9f9f9; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Indkøbsordre</h1>
            <p>PO Nummer: ${order.poNumber || order.id}</p>
            <p>Dato: ${formatDate(order.requestedAt)}</p>
          </div>
          
          <div class="order-info">
            <p><strong>Titel:</strong> ${order.title}</p>
            <p><strong>Beskrivelse:</strong> ${order.description}</p>
            <p><strong>Status:</strong> ${order.status === 'approved' ? 'Godkendt' : order.status}</p>
          </div>

          <table>
            <thead>
              <tr>
                <th>Produkt</th>
                <th>Antal</th>
                <th>Enhedspris</th>
                <th>Total</th>
                <th>Begrundelse</th>
              </tr>
            </thead>
            <tbody>
              ${order.orderLines.map(line => `
                <tr>
                  <td>${line.productName}</td>
                  <td>${line.qty}</td>
                  <td>${formatCurrency(line.unitCost)}</td>
                  <td>${formatCurrency(line.totalCost)}</td>
                  <td>${line.reason}</td>
                </tr>
              `).join('')}
              <tr class="total">
                <td colspan="3"><strong>Total</strong></td>
                <td><strong>${formatCurrency(order.totalAmount)}</strong></td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const totalSelectedValue = useMemo(() => {
    return productSuggestions
      .filter(s => selectedProducts.has(s.product.id))
      .reduce((sum, s) => sum + s.totalCost, 0);
  }, [productSuggestions, selectedProducts]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Indkøb</h1>
        <p className="text-muted-foreground">
          Indkøbsordrer og automatiske forslag
        </p>
      </div>

      {/* Order Suggestions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Ordreforslag ({productSuggestions.length})
            </div>
            
            {selectedProducts.size > 0 && (
              <Dialog open={isCreateOrderOpen} onOpenChange={setIsCreateOrderOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Opret ordre ({selectedProducts.size})
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Opret indkøbsordre</DialogTitle>
                  </DialogHeader>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="approver">Godkender</Label>
                      <Input
                        id="approver"
                        value={approver}
                        onChange={(e) => setApprover(e.target.value)}
                        placeholder="email@firma.dk"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="note">Bemærkning (valgfri)</Label>
                      <Textarea
                        id="note"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Tilføj en bemærkning til ordren..."
                        rows={3}
                      />
                    </div>
                    
                    <div className="bg-muted p-4 rounded-lg">
                      <p className="font-medium">Ordresammenfatning</p>
                      <p className="text-sm text-muted-foreground">
                        {selectedProducts.size} varer • {formatCurrency(totalSelectedValue)}
                      </p>
                    </div>
                    
                    <Button onClick={handleCreateOrder} className="w-full">
                      Send til godkendelse
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {productSuggestions.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
              <p className="text-muted-foreground">Alle produkter har tilstrækkelig lagerbeholdning</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <input
                      type="checkbox"
                      checked={selectedProducts.size === productSuggestions.length}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="rounded"
                    />
                  </TableHead>
                  <TableHead>Produkt</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Nuværende</TableHead>
                  <TableHead>Forventet</TableHead>
                  <TableHead>Anbefalet ordre</TableHead>
                  <TableHead>Pris</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productSuggestions.map(suggestion => (
                  <TableRow key={suggestion.product.id}>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={selectedProducts.has(suggestion.product.id)}
                        onChange={(e) => handleSelectProduct(suggestion.product.id, e.target.checked)}
                        className="rounded"
                      />
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{suggestion.product.name}</p>
                        <p className="text-sm text-muted-foreground">{suggestion.product.sku}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={
                          suggestion.projection.status === 'critical' ? 'destructive' :
                          suggestion.projection.status === 'low' ? 'destructive' :
                          'secondary'
                        }
                      >
                        {suggestion.projection.status === 'critical' && 'Kritisk'}
                        {suggestion.projection.status === 'low' && 'Lav'}
                        {suggestion.projection.status === 'optimal' && 'Optimal'}
                        {suggestion.projection.status === 'excess' && 'Overskud'}
                      </Badge>
                    </TableCell>
                    <TableCell>{suggestion.projection.availableQty} {suggestion.product.unit}</TableCell>
                    <TableCell>{suggestion.projection.projectedQty} {suggestion.product.unit}</TableCell>
                    <TableCell>{suggestion.recommendedOrderQty} {suggestion.product.unit}</TableCell>
                    <TableCell>{formatCurrency(suggestion.totalCost)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Purchase Orders */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Indkøbsordrer ({purchaseOrders.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {purchaseOrders.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Ingen godkendte indkøbsordrer endnu</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ordre</TableHead>
                  <TableHead>Dato</TableHead>
                  <TableHead>Varer</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Handlinger</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchaseOrders.map(order => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{order.poNumber || order.id}</p>
                        <p className="text-sm text-muted-foreground">{order.title}</p>
                      </div>
                    </TableCell>
                    <TableCell>{formatDate(order.requestedAt)}</TableCell>
                    <TableCell>{order.orderLines.length}</TableCell>
                    <TableCell>{formatCurrency(order.totalAmount)}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {order.poNumber ? 'BC Sandbox (Sim)' : 'Godkendt'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadPDF(order)}
                      >
                        <FileDown className="h-4 w-4 mr-2" />
                        PDF
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}