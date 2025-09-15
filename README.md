# Lager Notifikationssystem

En intelligent lager-overvågningsapp bygget med React + Vite + TypeScript. Systemet overvåger lagerstatus, beregner prognoser, udløser automatiske advarsler og håndterer indkøbsordrer med godkendelsesflow.

## 🚀 Installation & Kørsel

```bash
# Installer dependencies
npm install

# Start development server
npm run dev

# Build til produktion
npm run build
```

## 🔧 Power Apps Integration

Konfigureret til indlejring i Power Apps med HashRouter og statisk hosting.

## 📊 Features

- **Dashboard**: KPI'er og lagerindsigter
- **Lagerhåndtering**: Real-time status med prognoser  
- **Advarsler**: Automatiske alerts baseret på regler
- **Indkøb**: Ordreforslag med godkendelsesflow
- **Konfiguration**: Globale indstillinger
- **Data**: Import/export/backup funktionalitet

## 🧮 End-to-End Test

1. Gå til Lager → vælg produkter → "Foreslå ordre"
2. Send til godkendelse → godkend under Godkendelser  
3. Se PO i Indkøb → download PDF
4. Dashboard opdaterer automatisk

## 🛠️ Tech Stack

React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Zustand, HashRouter