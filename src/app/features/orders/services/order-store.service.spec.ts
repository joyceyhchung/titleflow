import { TestBed } from '@angular/core/testing';
import { OrderStoreService } from './order-store.service';

// Exercise the store's public reactive contract with the real mock service.
describe('OrderStoreService', () => {
  // Create a fresh testing injector for each scenario.
  beforeEach(() => {
    TestBed.configureTestingModule({});
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // The initial empty search should start in loading and complete after 400 ms.
  it('loads initial metrics and orders', () => {
    const store = TestBed.inject(OrderStoreService);
    expect(store.loading()).toBe(true);
    vi.advanceTimersByTime(400);
    expect(store.totalOrders()).toBe(3);
    expect(store.completedOrders()).toBe(1);
    expect(store.orders().length).toBe(3);
  });

  // Allow the first term to emit after debounce, then send a second term before
  // the first 400 ms request completes. Only the latest results should survive.
  it('cancels the stale search and shows the latest search result', () => {
    const store = TestBed.inject(OrderStoreService);
    vi.advanceTimersByTime(400);
    store.setQuery('Park');
    vi.advanceTimersByTime(300);
    store.setQuery('Hudson');
    vi.advanceTimersByTime(300);
    expect(store.loading()).toBe(true);
    vi.advanceTimersByTime(400);
    expect(store.orders().map(order => order.id)).toEqual(['TF-002']);
    expect(store.totalOrders()).toBe(3);
  });
});
