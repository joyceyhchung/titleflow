// DATA/API LAYER.
// handles any order related logic
// e.g. Search, Create, Update

import { Injectable } from '@angular/core';
import { Observable, timer, map } from 'rxjs';
import { TitleOrder, CreateOrderRequest, OrderStatus, OrderSearchResponse, OrderCounts } from '../models/order.model';

const SEED_ORDERS: readonly TitleOrder[] = [
  { id: 'TF-001', address: '124 Park Avenue', state: 'NY', county: 'New York', zipCode: '10017', propertyType: 'residential', parcelNumber: '', status: 'completed', createdAt: '2026-12-01' },
  { id: 'TF-002', address: '85 Hudson Street', state: 'NJ', county: 'Hudson', zipCode: '07302', propertyType: 'commercial', parcelNumber: 'H-1002', status: 'in_progress', createdAt: '2026-12-02' },
  { id: 'TF-003', address: '210 River Road', state: 'NJ', county: 'Bergen', zipCode: '07024', propertyType: 'residential', parcelNumber: '', status: 'pending', createdAt: '2026-12-03' }
];

@Injectable({ providedIn: 'root' })
export class OrderService {
  // Clone seed objects so this service never mutates the shared fixture objects.
  private orders: TitleOrder[] = SEED_ORDERS.map(order => ({ ...order }));
  // Continue the sequence after the three seed IDs; increment only on creation.
  private nextId: number = 4;

  /**
   * Returns matching orders plus counts for ALL orders. An empty query matches every row.
   */
  public search(query: string): Observable<OrderSearchResponse> {
    // Simulate a 400 ms API response.
    return timer(400).pipe(map(() => {
      // Normalize casing and surrounding whitespace once so comparisons are case-insensitive.
      const term = query.trim().toLowerCase();
      // Count all records in one pass before applying search filtering.
      const counts: OrderCounts = { pending: 0, inProgress: 0, completed: 0 };
      for (const order of this.orders) {
        if (order.status === 'pending') counts.pending++;
        else if (order.status === 'in_progress') counts.inProgress++;
        else counts.completed++;
      }
      // Match any searchable field, including both raw and display-friendly statuses.
      // Return new objects so callers cannot mutate the service's stored records.
      return {
        orders: this.orders.filter(order =>
          [order.id, order.address, order.state, order.county, order.zipCode, order.propertyType, order.status, order.status.replace('_', ' ')]
            .some(value => value.toLowerCase().includes(term))
        ).map(order => ({ ...order })),
        counts
      };
    }));
  }

  /**
   * Creates an order after simulated latency, assigns server-like fields, and returns it
   */
  public create(request: CreateOrderRequest): Observable<TitleOrder> {
    // Construct the new record at emission time rather than when the Observable is created.
    return timer(300).pipe(map(() => {
      const order: TitleOrder = {
        ...request,
        // Residential orders do not retain a commercial-only parcel number.
        parcelNumber: request.propertyType === 'commercial' ? request.parcelNumber : '',
        // Generate a sequential, zero-padded ID, then advance the counter.
        id: 'TF-' + String(this.nextId++).padStart(3, '0'),
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      // Replace the array and prepend the new order so it appears first in unfiltered results.
      this.orders = [order, ...this.orders];
      // Return a copy instead of exposing the private stored object.
      return { ...order };
    }));
  }

  /**
   * Advances an existing order to the next legal status. Rejects unknown IDs and
   * skipped, reversed or repeated transitions before any mutation.
   */
  public updateStatus(id: string, status: OrderStatus): Observable<TitleOrder> {
    return timer(300).pipe(map(() => {
      // Locate the record by its stable ID; fail the Observable if it does not exist.
      const existing = this.orders.find(order => order.id === id);
      if (!existing) throw new Error('Order not found');
      // One authorized next state per status; null makes completed a terminal state.
      const validNext: Record<OrderStatus, OrderStatus | null> = {
        pending: 'in_progress', in_progress: 'completed', completed: null
      };
      // Compare the requested state to the only legal next state; throw into the error channel.
      if (validNext[existing.status] !== status) throw new Error('Invalid status transition');
      // Create a replacement record and array rather than changing the existing object in place.
      const updated: TitleOrder = { ...existing, status };
      this.orders = this.orders.map(order => order.id === id ? updated : order);
      // Return a copy of the updated record for the caller.
      return { ...updated };
    }));
  }
}
