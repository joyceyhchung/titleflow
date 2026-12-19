export type OrderStatus =
  | 'pending'
  | 'in_progress'
  | 'completed';

export type PropertyType =
  | 'residential'
  | 'commercial';

export interface TitleOrder {
  readonly id: string;
  address: string;
  state: string;
  county: string;
  zipCode: string;
  propertyType: PropertyType;
  parcelNumber: string;
  status: OrderStatus;
  readonly createdAt: string;
}

export type CreateOrderRequest = Omit<
  TitleOrder,
  'id' | 'status' | 'createdAt'
>;

export interface OrderCounts {
  pending: number;
  inProgress: number;
  completed: number;
}

export interface OrderSearchResponse {
  orders: TitleOrder[];
  counts: OrderCounts;
}
