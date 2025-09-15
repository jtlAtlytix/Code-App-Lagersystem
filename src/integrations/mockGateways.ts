/**
 * Mock gateways for simulating external integrations
 */

export interface SendToTeamsResponse {
  ok: boolean;
  messageId: string;
}

export interface CreateBCSandboxPOResponse {
  ok: boolean;
  poNumber: string;
  bcOrderId: string;
}

/**
 * Mock Teams notification
 */
export async function sendToTeams(
  message: string,
  recipient: string
): Promise<SendToTeamsResponse> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return {
    ok: true,
    messageId: `teams-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  };
}

/**
 * Mock Business Central PO creation
 */
export async function createBCSandboxPO(
  orderData: {
    supplierId: string;
    orderLines: Array<{
      productId: string;
      qty: number;
      unitCost: number;
    }>;
    totalAmount: number;
  }
): Promise<CreateBCSandboxPOResponse> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  const poNumber = `PO-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
  const bcOrderId = `bc-${Math.random().toString(36).substr(2, 12)}`;
  
  return {
    ok: true,
    poNumber,
    bcOrderId
  };
}