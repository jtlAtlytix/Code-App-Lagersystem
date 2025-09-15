import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Product, InboundOrder, ProductionPlan, ApprovalRequest, GlobalConfig } from '@/types';
import productsData from '@/data/products.json';
import inboundData from '@/data/inbound.json';
import productionData from '@/data/production.json';
import approvalsData from '@/data/approvals.json';

interface AppState {
  // Data
  products: Product[];
  inboundOrders: InboundOrder[];
  productionPlans: ProductionPlan[];
  approvalRequests: ApprovalRequest[];
  
  // Configuration
  config: GlobalConfig;
  
  // Actions
  updateProduct: (id: string, updates: Partial<Product>) => void;
  addApprovalRequest: (request: ApprovalRequest) => void;
  updateApprovalRequest: (id: string, updates: Partial<ApprovalRequest>) => void;
  resetToDemo: () => void;
  updateConfig: (updates: Partial<GlobalConfig>) => void;
  exportData: () => string;
  importData: (data: string) => void;
}

const initialConfig: GlobalConfig = {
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

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial data
      products: productsData as Product[],
      inboundOrders: inboundData as InboundOrder[],
      productionPlans: productionData as ProductionPlan[],
      approvalRequests: approvalsData as ApprovalRequest[],
      config: initialConfig,

      // Actions
      updateProduct: (id, updates) =>
        set((state) => ({
          products: state.products.map((p) =>
            p.id === id ? { ...p, ...updates } : p
          ),
        })),

      addApprovalRequest: (request) =>
        set((state) => ({
          approvalRequests: [...state.approvalRequests, request],
        })),

      updateApprovalRequest: (id, updates) =>
        set((state) => ({
          approvalRequests: state.approvalRequests.map((r) =>
            r.id === id ? { ...r, ...updates } : r
          ),
        })),

      updateConfig: (updates) =>
        set((state) => ({
          config: { ...state.config, ...updates },
        })),

      resetToDemo: () =>
        set({
          products: productsData as Product[],
          inboundOrders: inboundData as InboundOrder[],
          productionPlans: productionData as ProductionPlan[],
          approvalRequests: [],
          config: initialConfig,
        }),

      exportData: () => {
        const state = get();
        return JSON.stringify({
          products: state.products,
          inboundOrders: state.inboundOrders,
          productionPlans: state.productionPlans,
          approvalRequests: state.approvalRequests,
          config: state.config,
        }, null, 2);
      },

      importData: (data) => {
        try {
          const parsed = JSON.parse(data);
          set({
            products: parsed.products || [],
            inboundOrders: parsed.inboundOrders || [],
            productionPlans: parsed.productionPlans || [],
            approvalRequests: parsed.approvalRequests || [],
            config: parsed.config || initialConfig,
          });
        } catch (error) {
          console.error('Failed to import data:', error);
          throw new Error('Ugyldig dataformat');
        }
      },
    }),
    {
      name: 'lager-system-storage',
    }
  )
);