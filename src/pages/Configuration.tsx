import { useState } from 'react';
import { useAppStore } from '@/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Settings, Save, RotateCcw } from 'lucide-react';
import { GlobalConfig } from '@/types';
import { useToast } from '@/hooks/use-toast';

export default function Configuration() {
  const { config, updateConfig } = useAppStore();
  const [localConfig, setLocalConfig] = useState<GlobalConfig>(config);
  const { toast } = useToast();

  const handleSave = () => {
    updateConfig(localConfig);
    toast({
      title: "Indstillinger gemt",
      description: "Konfigurationen er opdateret"
    });
  };

  const handleReset = () => {
    const defaultConfig: GlobalConfig = {
      alertSettings: {
        enableReorderAlerts: true,
        enableSafetyStockAlerts: true,
        enableTargetLevelAlerts: true,
        lookAheadDays: 14,
      },
      forecastSettings: {
        method: 'none',
        periods: 4,
      },
      approvalSettings: {
        requireApprovalAbove: 5000,
        defaultApprover: 'system@company.dk',
      },
      bufferSettings: {
        defaultSafetyStockDays: 7,
        defaultLeadTimeBuffer: 2,
      },
    };
    
    setLocalConfig(defaultConfig);
    toast({
      title: "Indstillinger nulstillet",
      description: "Alle indstillinger er sat tilbage til standard"
    });
  };

  const updateAlertSettings = (key: keyof typeof localConfig.alertSettings, value: any) => {
    setLocalConfig(prev => ({
      ...prev,
      alertSettings: {
        ...prev.alertSettings,
        [key]: value
      }
    }));
  };

  const updateForecastSettings = (key: keyof typeof localConfig.forecastSettings, value: any) => {
    setLocalConfig(prev => ({
      ...prev,
      forecastSettings: {
        ...prev.forecastSettings,
        [key]: value
      }
    }));
  };

  const updateApprovalSettings = (key: keyof typeof localConfig.approvalSettings, value: any) => {
    setLocalConfig(prev => ({
      ...prev,
      approvalSettings: {
        ...prev.approvalSettings,
        [key]: value
      }
    }));
  };

  const updateBufferSettings = (key: keyof typeof localConfig.bufferSettings, value: any) => {
    setLocalConfig(prev => ({
      ...prev,
      bufferSettings: {
        ...prev.bufferSettings,
        [key]: value
      }
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Konfiguration</h1>
          <p className="text-muted-foreground">
            Globale indstillinger for systemet
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Nulstil
          </Button>
          <Button onClick={handleSave}>
            <Save className="h-4 w-4 mr-2" />
            Gem
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Alert Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Advarsel indstillinger
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Genbestillings-advarsler</Label>
                <p className="text-sm text-muted-foreground">
                  Advarsel når lageret når genbestillingspunktet
                </p>
              </div>
              <Switch
                checked={localConfig.alertSettings.enableReorderAlerts}
                onCheckedChange={(checked) => updateAlertSettings('enableReorderAlerts', checked)}
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Sikkerhedslager-advarsler</Label>
                <p className="text-sm text-muted-foreground">
                  Kritiske advarsler ved sikkerhedslager
                </p>
              </div>
              <Switch
                checked={localConfig.alertSettings.enableSafetyStockAlerts}
                onCheckedChange={(checked) => updateAlertSettings('enableSafetyStockAlerts', checked)}
              />
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Målniveau-advarsler</Label>
                <p className="text-sm text-muted-foreground">
                  Advarsel når under ønsket lagerniveau
                </p>
              </div>
              <Switch
                checked={localConfig.alertSettings.enableTargetLevelAlerts}
                onCheckedChange={(checked) => updateAlertSettings('enableTargetLevelAlerts', checked)}
              />
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="lookAheadDays">Prognosedage frem</Label>
              <Input
                id="lookAheadDays"
                type="number"
                value={localConfig.alertSettings.lookAheadDays}
                onChange={(e) => updateAlertSettings('lookAheadDays', parseInt(e.target.value) || 14)}
                min={1}
                max={365}
              />
              <p className="text-sm text-muted-foreground">
                Hvor mange dage frem systemet skal beregne lagerstatus
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Forecast Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Prognose indstillinger</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="forecast-method">Prognosemetode</Label>
              <Select
                value={localConfig.forecastSettings.method}
                onValueChange={(value: 'none' | 'ma4') => updateForecastSettings('method', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Vælg prognosemetode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Ingen prognose</SelectItem>
                  <SelectItem value="ma4">Glidende gennemsnit (4 perioder)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                {localConfig.forecastSettings.method === 'none' 
                  ? "Prognose er deaktiveret" 
                  : "Bruger historisk data til at forudsige fremtidig efterspørgsel"}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="forecast-periods">Antal perioder</Label>
              <Input
                id="forecast-periods"
                type="number"
                value={localConfig.forecastSettings.periods}
                onChange={(e) => updateForecastSettings('periods', parseInt(e.target.value) || 4)}
                min={1}
                max={12}
                disabled={localConfig.forecastSettings.method === 'none'}
              />
              <p className="text-sm text-muted-foreground">
                Antal historiske perioder brugt til prognose
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Approval Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Godkendelse indstillinger</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="approval-limit">Godkendelsesgrænse (DKK)</Label>
              <Input
                id="approval-limit"
                type="number"
                value={localConfig.approvalSettings.requireApprovalAbove}
                onChange={(e) => updateApprovalSettings('requireApprovalAbove', parseInt(e.target.value) || 5000)}
                min={0}
              />
              <p className="text-sm text-muted-foreground">
                Ordrer over dette beløb kræver godkendelse
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="default-approver">Standard godkender</Label>
              <Input
                id="default-approver"
                value={localConfig.approvalSettings.defaultApprover}
                onChange={(e) => updateApprovalSettings('defaultApprover', e.target.value)}
                placeholder="email@firma.dk"
              />
              <p className="text-sm text-muted-foreground">
                E-mail til standard godkender
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Buffer Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Buffer indstillinger</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="safety-stock-days">Standard sikkerhedslager (dage)</Label>
              <Input
                id="safety-stock-days"
                type="number"
                value={localConfig.bufferSettings.defaultSafetyStockDays}
                onChange={(e) => updateBufferSettings('defaultSafetyStockDays', parseInt(e.target.value) || 7)}
                min={0}
                max={365}
              />
              <p className="text-sm text-muted-foreground">
                Standard antal dages sikkerhedslager for nye produkter
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="lead-time-buffer">Leveringstid buffer (dage)</Label>
              <Input
                id="lead-time-buffer"
                type="number"
                value={localConfig.bufferSettings.defaultLeadTimeBuffer}
                onChange={(e) => updateBufferSettings('defaultLeadTimeBuffer', parseInt(e.target.value) || 2)}
                min={0}
                max={30}
              />
              <p className="text-sm text-muted-foreground">
                Ekstra dage lagt til leveringstid som sikkerhed
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}