// STATE LAYER.
// coordinates asynchronous order operations and exposes UI state/derived state.
// the dashboard uses this boundary instead of invoking the API directly.

import { Injectable, inject, signal, computed, WritableSignal, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Subject, combineLatest, debounceTime, distinctUntilChanged, switchMap, startWith, catchError, firstValueFrom, map, of } from 'rxjs';
import { OrderService } from '../../../core/services/order.service';
import { CreateOrderRequest, OrderSearchResponse, OrderStatus, TitleOrder } from '../../../core/models/order.model';

// Discriminated union: a request is loading, successful with data, or failed with a message.
// Checking status lets TypeScript narrow which fields are safe to read.
type LoadState =
  | { status: 'loading' }
  | { status: 'success'; data: OrderSearchResponse }
  | { status: 'error'; message: string };

// Reuse a consistent initial/loading state; empty counts are fallback values, not API results.
const LOADING: LoadState = { status: 'loading' };
const EMPTY_COUNTS = { pending: 0, inProgress: 0, completed: 0 };

@Injectable({ providedIn: 'root' })
export class OrderStoreService {
  private readonly api: OrderService = inject(OrderService);
  // BehaviorSubject keeps the latest search text, initially empty;
  // refresh is a separate trigger that can reissue the same search after a mutation or retry.
  private readonly query$: BehaviorSubject<string> = new BehaviorSubject('');
  private readonly refresh$: Subject<void> = new Subject<void>();
  // Writable signals are private so only the store can control mutation progress and errors.
  private readonly savingState: WritableSignal<boolean> = signal(false);
  private readonly mutationErrorState: WritableSignal<string> = signal('');

  // Expose read-only signals for the template and child components.
  readonly saving: Signal<boolean> = this.savingState.asReadonly();
  readonly mutationError: Signal<string> = this.mutationErrorState.asReadonly();

  // Normalize search text, wait until typing pauses, and suppress identical terms.
  private readonly search$ = this.query$.pipe(
    map(query => query.trim()),
    // Wait for 300 ms of inactivity; avoid sending a request for every keystroke.
    debounceTime(300),
    // Emit an empty query immediately rather than delaying the first dashboard load.
    startWith(''),
    // Skip consecutive equal normalized values; an explicit refresh bypasses this comparison.
    distinctUntilChanged()
  );

  // Bridge the RxJS request stream into a signal. toSignal subscribes during construction
  // and cleans up its subscription when the owning injection context is destroyed.
  readonly state = toSignal(
    // Combine the latest search and refresh trigger. startWith(undefined) primes the refresh
    // stream so combineLatest can emit without waiting for the first user-triggered refresh.
    combineLatest([this.search$, this.refresh$.pipe(startWith(undefined))]).pipe(
      // Unsubscribe from a previous pending request when a newer search or refresh arrives.
      // This prevents stale search results from replacing newer results.
      switchMap(([query]) => this.api.search(query).pipe(
        // Convert the API response to the success variant of LoadState.
        map((data): LoadState => ({ status: 'success', data })),
        // Emit loading for every new request, before its response arrives.
        startWith(LOADING),
        // Handle errors within the inner Observable so an error becomes a UI state without
        // ending the outer search stream; later typing or refresh can recover.
        catchError(() => of<LoadState>({ status: 'error', message: 'Unable to load orders.' }))
      ))
    ),
    // Supply a synchronous fallback until the first Observable value is available.
    { initialValue: LOADING }
  );

  // Derive the visible rows from successful API data only; return an empty list otherwise.
  // Computed signals memoize their result until a dependency changes.
  readonly orders = computed((): readonly TitleOrder[] => {
    const state = this.state();
    return state.status === 'success' ? state.data.orders : [];
  });

  // Expose the server-like summary separately from the displayed list.
  readonly counts = computed(() => {
    // Read counts from the response, not the filtered orders, so dashboard totals stay global.
    const state = this.state();
    return state.status === 'success' ? state.data.counts : EMPTY_COUNTS;
  });

  // Compute total from all three status counts; there is no separate total to synchronize.
  readonly totalOrders = computed(() => {
    const { pending, inProgress, completed } = this.counts();
    return pending + inProgress + completed;
  });
  // Project individual metrics from the same count signal.
  readonly completedOrders = computed(() => this.counts().completed);
  // Track orders undergoing a title search.
  readonly inProgressOrders = computed(() => this.counts().inProgress);
  // Allow the template to choose loading controls and avoid showing zero counts as real data.
  readonly loading = computed(() => this.state().status === 'loading');
  // Expose only a load-error message; success and loading have no load error.
  readonly error = computed(() => {
    const state = this.state();
    return state.status === 'error' ? state.message : '';
  });

  // Push text into the debounced search stream; the component does not request data directly.
  setQuery(query: string): void { this.query$.next(query); }
  // Reissue the latest normalized query even when the search text has not changed.
  refresh(): void { this.refresh$.next(); }
  // Clear stale write errors when starting a new interaction or closing the form.
  clearMutationError(): void { this.mutationErrorState.set(''); }

  // Delegate to the shared mutation helper. firstValueFrom converts the one-response
  // Observable into a promise and subscribes to execute the mock API call.
  createOrder(request: CreateOrderRequest): Promise<boolean> {
    return this.mutate(() => firstValueFrom(this.api.create(request)));
  }

  // Advance an order through the same mutation flow and error handling as creation.
  updateStatus(id: string, status: OrderStatus): Promise<boolean> {
    return this.mutate(() => firstValueFrom(this.api.updateStatus(id, status)));
  }

  // Centralize write lifecycle for create and update. Accept a deferred action so no API
  // operation starts until the duplicate-write guard has been checked.
  private async mutate(action: () => Promise<unknown>): Promise<boolean> {
    // Only allow one mutation at a time; overlapping submissions resolve false immediately.
    if (this.savingState()) return false;
    // Lock mutation controls and clear errors before beginning the write.
    this.savingState.set(true);
    this.clearMutationError();
    try {
      // Wait for the API to finish. The service has committed its in-memory change on success.
      await action();
      // Reload the current search and global metrics from the source of truth.
      this.refresh();
      // Notify the dashboard of success so it can close the form and reset the search.
      return true;
      // Catch write failures without closing the form; expose a user-friendly message.
    } catch {
      this.mutationErrorState.set('Unable to save changes. Please try again.');
      // A failed action should not be treated as a completed submission.
      return false;
      // Always unlock controls on success or failure; never leave the UI stuck saving.
    } finally {
      this.savingState.set(false);
    }
  }
}
