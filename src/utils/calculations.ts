import { Product, InboundOrder, ProductionPlan, Alert, InventoryInsight, InventoryStatus } from '@/types';
import { addDays, format, parseISO } from 'date-fns';
import { da } from 'date-fns/locale';

export interface ProjectionData {
  availableQty: number;
  projectedQty: number;
  forecastDemand: number;
  recommendedOrderQty: number;
  daysOfStock: number;
  status: InventoryStatus;
}

/**
 * Calculate projected inventory for a product
 */
export function calculateProjectedInventory(
  product: Product,
  inboundOrders: InboundOrder[],
  productionPlans: ProductionPlan[],
  forecastMethod: 'none' | 'ma4' = 'none',
  lookAheadDays: number = 14
): ProjectionData {
  const now = new Date();
  const futureDate = addDays(now, lookAheadDays);

  // Calculate inbound qty within timeframe
  const relevantInbound = inboundOrders
    .filter(order => 
      order.productId === product.id && 
      parseISO(order.eta) <= futureDate
    )
    .reduce((sum, order) => sum + order.qty, 0);

  // Calculate planned production within timeframe
  const relevantProduction = productionPlans
    .filter(plan => 
      plan.productId === product.id && 
      parseISO(plan.dueDate) <= futureDate
    )
    .reduce((sum, plan) => sum + plan.qty, 0);

  // Available quantity (on hand minus reserved)
  const availableQty = product.onHandQty - product.reservedQty;

  // Simple forecast demand (placeholder - could be enhanced with historical data)
  let forecastDemand = 0;
  if (forecastMethod === 'ma4') {
    // Simple approximation: assume historical average daily consumption
    // In real implementation, this would use historical consumption data
    const estimatedDailyConsumption = product.reorderPoint / (product.leadTimeDays || 7);
    forecastDemand = estimatedDailyConsumption * lookAheadDays;
  }

  // Projected quantity
  const projectedQty = availableQty + relevantInbound + relevantProduction - forecastDemand;

  // Days of stock
  const estimatedDailyConsumption = Math.max(1, product.reorderPoint / (product.leadTimeDays || 7));
  const daysOfStock = availableQty / estimatedDailyConsumption;

  // Determine status
  let status: InventoryStatus = 'optimal';
  if (projectedQty <= product.safetyStock) {
    status = 'critical';
  } else if (projectedQty <= product.reorderPoint) {
    status = 'low';
  } else if (projectedQty > product.targetLevel * 1.5) {
    status = 'excess';
  }

  // Calculate recommended order quantity
  const shortfall = Math.max(0, product.targetLevel - projectedQty);
  const recommendedOrderQty = shortfall > 0 
    ? Math.max(
        product.minOrderQty,
        Math.ceil(shortfall / product.orderMultiple) * product.orderMultiple
      )
    : 0;

  return {
    availableQty,
    projectedQty,
    forecastDemand,
    recommendedOrderQty,
    daysOfStock,
    status,
  };
}

/**
 * Generate alerts for a product based on current inventory levels
 */
export function generateAlertsForProduct(
  product: Product,
  projection: ProjectionData,
  config: {
    enableReorderAlerts: boolean;
    enableSafetyStockAlerts: boolean;
    enableTargetLevelAlerts: boolean;
  }
): Alert[] {
  const alerts: Alert[] = [];
  const now = new Date().toISOString();

  if (config.enableSafetyStockAlerts && projection.projectedQty <= product.safetyStock) {
    alerts.push({
      id: `alert-${product.id}-safety`,
      productId: product.id,
      type: 'safety_stock',
      severity: 'critical',
      message: `Kritisk lagerstand for ${product.name}. Forventet beholdning: ${projection.projectedQty} ${product.unit}`,
      createdAt: now,
      acknowledged: false,
    });
  } else if (config.enableReorderAlerts && projection.projectedQty <= product.reorderPoint) {
    alerts.push({
      id: `alert-${product.id}-reorder`,
      productId: product.id,
      type: 'reorder',
      severity: 'high',
      message: `Lav beholdning for ${product.name}. Forventet beholdning: ${projection.projectedQty} ${product.unit}`,
      createdAt: now,
      acknowledged: false,
    });
  } else if (config.enableTargetLevelAlerts && projection.projectedQty < product.targetLevel) {
    alerts.push({
      id: `alert-${product.id}-target`,
      productId: product.id,
      type: 'target_level',
      severity: 'medium',
      message: `Under ønsket niveau for ${product.name}. Forventet beholdning: ${projection.projectedQty} ${product.unit}`,
      createdAt: now,
      acknowledged: false,
    });
  }

  return alerts;
}

/**
 * Calculate key performance indicators for the dashboard
 */
export function calculateKPIs(
  products: Product[],
  projections: Map<string, ProjectionData>
) {
  const totalProducts = products.filter(p => p.active).length;
  const criticalProducts = Array.from(projections.values()).filter(p => p.status === 'critical').length;
  const lowStockProducts = Array.from(projections.values()).filter(p => p.status === 'low').length;
  
  // Calculate estimated inventory value
  const totalInventoryValue = products
    .filter(p => p.active)
    .reduce((sum, product) => {
      const projection = projections.get(product.id);
      return sum + (projection?.availableQty || 0) * product.cost;
    }, 0);

  // Projected stockouts in next 30 days
  const projectedStockouts = Array.from(projections.entries())
    .filter(([id, projection]) => {
      const product = products.find(p => p.id === id);
      return product && projection.daysOfStock < 30 && projection.daysOfStock > 0;
    }).length;

  return {
    totalProducts,
    criticalProducts,
    lowStockProducts,
    totalInventoryValue,
    projectedStockouts,
  };
}

/**
 * Generate inventory insights with actionable recommendations
 */
export function generateInventoryInsights(
  products: Product[],
  projections: Map<string, ProjectionData>
): InventoryInsight[] {
  const insights: InventoryInsight[] = [];

  products.forEach(product => {
    const projection = projections.get(product.id);
    if (!projection || !product.active) return;

    let recommendedAction = '';
    let priority = 0;

    switch (projection.status) {
      case 'critical':
        recommendedAction = `Øjeblikkelig bestilling anbefales: ${projection.recommendedOrderQty} ${product.unit}`;
        priority = 1;
        break;
      case 'low':
        recommendedAction = `Planlæg bestilling: ${projection.recommendedOrderQty} ${product.unit}`;
        priority = 2;
        break;
      case 'excess':
        recommendedAction = 'Overvej at reducere fremtidige bestillinger';
        priority = 4;
        break;
      default:
        recommendedAction = 'Ingen handling påkrævet';
        priority = 3;
    }

    insights.push({
      productId: product.id,
      status: projection.status,
      projectedQty: projection.projectedQty,
      daysOfStock: projection.daysOfStock,
      recommendedAction,
      priority,
    });
  });

  return insights.sort((a, b) => a.priority - b.priority);
}