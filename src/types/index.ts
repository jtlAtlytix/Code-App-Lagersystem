export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  onHandQty: number;
  reservedQty: number;
  inboundQty: number;
  plannedProductionQty: number;
  reorderPoint: number;
  safetyStock: number;
  targetLevel: number;
  leadTimeDays: number;
  supplier: string;
  cost: number;
  minOrderQty: number;
  orderMultiple: number;
  active: boolean;
}

export interface InboundOrder {
  id: string;
  productId: string;
  qty: number;
  eta: string;
}

export interface ProductionPlan {
  id: string;
  productId: string;
  qty: number;
  dueDate: string;
}

export interface ApprovalRequest {
  id: string;
  type: 'purchase_order';
  title: string;
  description: string;
  totalAmount: number;
  currency: string;
  requestedBy: string;
  requestedAt: string;
  approver: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  poNumber?: string;
  orderLines: OrderLine[];
  metadata?: Record<string, any>;
}

export interface OrderLine {
  productId: string;
  productName: string;
  qty: number;
  unitCost: number;
  totalCost: number;
  reason: string;
}

export interface GlobalConfig {
  alertSettings: {
    enableReorderAlerts: boolean;
    enableSafetyStockAlerts: boolean;
    enableTargetLevelAlerts: boolean;
    lookAheadDays: number;
  };
  forecastSettings: {
    method: 'none' | 'ma4';
    periods: number;
  };
  approvalSettings: {
    requireApprovalAbove: number;
    defaultApprover: string;
  };
  bufferSettings: {
    defaultSafetyStockDays: number;
    defaultLeadTimeBuffer: number;
  };
}

export interface Alert {
  id: string;
  productId: string;
  type: 'reorder' | 'safety_stock' | 'target_level';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  createdAt: string;
  acknowledged: boolean;
}

export interface KPI {
  label: string;
  value: number | string;
  trend?: 'up' | 'down' | 'stable';
  format?: 'number' | 'currency' | 'percentage';
}

export type InventoryStatus = 'optimal' | 'low' | 'critical' | 'excess';

export interface InventoryInsight {
  productId: string;
  status: InventoryStatus;
  projectedQty: number;
  daysOfStock: number;
  recommendedAction?: string;
  priority: number;
}