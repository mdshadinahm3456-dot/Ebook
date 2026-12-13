export type PaymentStatusLabel =
  | 'Pending Verification'
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED';

export type OrderStatusCode = 'PENDING' | 'PROCESSING' | 'DELIVERED' | 'REJECTED';
export type DeliveryStatusCode = 'PENDING' | 'PROCESSING' | 'DELIVERED' | 'CANCELLED';

export interface ConfirmedOrderData {
  orderId: string;
  trackingToken?: string;
  product: string;
  edition: string;
  format: string;
  included: string;
  packageId: 'ebook-only' | 'bundle-offer';
  packageTitle: string;
  total: number;
  paymentMethodLabel: string;
  paymentStatus: PaymentStatusLabel;
  orderStatus?: OrderStatusCode;
  deliveryStatus?: DeliveryStatusCode;
  createdAt: string;
  statusUpdatedAt?: string | null;
  maskedEmail?: string;
}
