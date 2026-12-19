import { TestBed } from '@angular/core/testing';
import { OrderService } from './order.service';
import { TitleOrder } from '../models/order.model';

// Use Angular DI and a fresh service instance for each test; fakeAsync and tick
// advance the mock API timers synchronously without real waiting.
describe('OrderService', () => {
  let service: OrderService;
  // Reset the testing injector so each test starts from the same seed records.
  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(OrderService);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Check case-insensitive filtering AND verify counts represent the full dataset.
  it('searches case-insensitively without filtering global metrics', () => {
    service.search('HUDSON').subscribe(result => {
      expect(result.orders.map(order => order.id)).toEqual(['TF-002']);
      expect(result.counts).toEqual({ pending: 1, inProgress: 1, completed: 1 });
    });
    vi.advanceTimersByTime(400);
  });

  // A new record receives the next ID and begins in the pending state.
  it('assigns new orders a unique ID and pending state', () => {
    let created: TitleOrder | undefined;
    service.create({ address: '10 Main Street', state: 'NJ', county: 'Bergen', zipCode: '07024', propertyType: 'residential', parcelNumber: '' })
      .subscribe(order => { created = order; });
    vi.advanceTimersByTime(300);
    expect(created?.id).toBe('TF-004');
    expect(created?.status).toBe('pending');
  });

  // Simulate two permitted writes; search afterward to confirm counts reflect persistence.
  it('advances status and recalculates counts', () => {
    service.updateStatus('TF-003', 'in_progress').subscribe();
    vi.advanceTimersByTime(300);
    service.updateStatus('TF-003', 'completed').subscribe();
    vi.advanceTimersByTime(300);
    service.search('TF-003').subscribe(result => {
      expect(result.orders[0].status).toBe('completed');
      expect(result.counts.completed).toBe(2);
    });
    vi.advanceTimersByTime(400);
  });

  // Unknown IDs must enter the Observable error channel rather than silently succeeding.
  it('rejects an unknown ID', () => {
    let message = '';
    service.updateStatus('INVALID', 'completed').subscribe({ error: (error: Error) => { message = error.message; } });
    vi.advanceTimersByTime(300);
    expect(message).toBe('Order not found');
  });

  // A pending order cannot bypass the in-progress state.
  it('rejects a skipped status transition', () => {
    let message = '';
    service.updateStatus('TF-003', 'completed').subscribe({ error: (error: Error) => { message = error.message; } });
    vi.advanceTimersByTime(300);
    expect(message).toBe('Invalid status transition');
  });
});
