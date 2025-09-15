import { useState, useRef } from 'react';
import { useAppStore } from '@/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Download, Upload, RotateCcw, Database, FileText, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function DataManagement() {
  const { 
    products, 
    inboundOrders, 
    productionPlans, 
    approvalRequests, 
    config,
    resetToDemo,
    exportData,
    importData
  } = useAppStore();
  
  const [importText, setImportText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleExportJSON = () => {
    const data = exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lager-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Data eksporteret",
      description: "JSON backup fil er downloadet"
    });
  };

  const handleExportCSV = () => {
    // Simple CSV export of products
    const headers = ['SKU', 'Navn', 'Kategori', 'Enhed', 'Beholdning', 'Reserveret', 'Genbestil ved', 'Sikkerhedslager', 'Målniveau', 'Leveringstid', 'Leverandør', 'Kostpris'];
    const rows = products.map(p => [
      p.sku,
      p.name,
      p.category,
      p.unit,
      p.onHandQty,
      p.reservedQty,
      p.reorderPoint,
      p.safetyStock,
      p.targetLevel,
      p.leadTimeDays,
      p.supplier,
      p.cost
    ]);
    
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `produkter-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "CSV eksporteret",
      description: "Produktdata er downloadet som CSV"
    });
  };

  const handleImportFromText = () => {
    if (!importText.trim()) {
      toast({
        title: "Fejl",
        description: "Indtast data der skal importeres",
        variant: "destructive"
      });
      return;
    }

    try {
      importData(importText);
      setImportText('');
      toast({
        title: "Data importeret",
        description: "Alle data er blevet opdateret"
      });
    } catch (error) {
      toast({
        title: "Import fejl",
        description: error instanceof Error ? error.message : "Ugyldigt dataformat",
        variant: "destructive"
      });
    }
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result as string;
        importData(data);
        toast({
          title: "Fil importeret",
          description: `Data fra ${file.name} er importeret`
        });
      } catch (error) {
        toast({
          title: "Import fejl",
          description: error instanceof Error ? error.message : "Kunne ikke læse filen",
          variant: "destructive"
        });
      }
    };
    reader.readAsText(file);
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleReset = () => {
    if (window.confirm('Er du sikker på at du vil nulstille alle data til demo data? Dette kan ikke fortrydes.')) {
      resetToDemo();
      toast({
        title: "Data nulstillet",
        description: "Alle data er sat tilbage til demo data"
      });
    }
  };

  const getDataStats = () => {
    return {
      products: products.length,
      activeProducts: products.filter(p => p.active).length,
      inboundOrders: inboundOrders.length,
      productionPlans: productionPlans.length,
      approvalRequests: approvalRequests.length,
      pendingApprovals: approvalRequests.filter(a => a.status === 'pending').length
    };
  };

  const stats = getDataStats();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Data håndtering</h1>
        <p className="text-muted-foreground">
          Import, export og datahåndtering
        </p>
      </div>

      {/* Data Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Data oversigt
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold">{stats.products}</div>
              <div className="text-sm text-muted-foreground">Produkter total</div>
              <div className="text-xs text-muted-foreground">({stats.activeProducts} aktive)</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold">{stats.inboundOrders}</div>
              <div className="text-sm text-muted-foreground">Indgående ordrer</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold">{stats.productionPlans}</div>
              <div className="text-sm text-muted-foreground">Produktionsplaner</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold">{stats.approvalRequests}</div>
              <div className="text-sm text-muted-foreground">Godkendelsesanmodninger</div>
              <div className="text-xs text-muted-foreground">({stats.pendingApprovals} afventer)</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Export */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Eksporter data
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Button onClick={handleExportJSON} className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Download JSON backup
              </Button>
              <p className="text-sm text-muted-foreground mt-2">
                Komplet backup af alle data i JSON format
              </p>
            </div>
            
            <Separator />
            
            <div>
              <Button onClick={handleExportCSV} variant="outline" className="w-full">
                <FileText className="h-4 w-4 mr-2" />
                Download produkter som CSV
              </Button>
              <p className="text-sm text-muted-foreground mt-2">
                Produktdata i CSV format til regneark
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Import */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Importer data
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="file-import">Upload fil</Label>
              <Input
                id="file-import"
                type="file"
                accept=".json"
                onChange={handleFileImport}
                ref={fileInputRef}
                className="mt-1"
              />
              <p className="text-sm text-muted-foreground mt-1">
                Upload JSON backup fil
              </p>
            </div>
            
            <Separator />
            
            <div>
              <Label htmlFor="import-text">Eller indsæt JSON data</Label>
              <Textarea
                id="import-text"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Indsæt JSON data her..."
                rows={6}
                className="mt-1 font-mono text-sm"
              />
              <Button 
                onClick={handleImportFromText} 
                className="w-full mt-2"
                disabled={!importText.trim()}
              >
                <Upload className="h-4 w-4 mr-2" />
                Importer data
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reset */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            Farezone
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium">Nulstil til demo data</h3>
              <p className="text-sm text-muted-foreground">
                Dette vil slette alle dine data og genindlæse standard demo data. 
                Handlingen kan ikke fortrydes.
              </p>
            </div>
            
            <Button onClick={handleReset} variant="destructive">
              <RotateCcw className="h-4 w-4 mr-2" />
              Nulstil alle data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}