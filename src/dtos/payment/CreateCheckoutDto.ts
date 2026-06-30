export interface CreateCheckoutDto {
  tenantId: number;
  editionId: number;
  billingCycle: 'monthly' | 'yearly'; 
  successUrl: string; 
  cancelUrl: string;  
}