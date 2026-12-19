// Component to connect components to the store
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { OrderStoreService } from '../services/order-store.service';
import { OrderListComponent } from '../order-list/order-list.component';
import { OrderFormComponent } from '../order-form/order-form.component';
import { CreateOrderRequest, OrderStatus } from '../../../core/models/order.model';

// Container (smart) component: connects the feature store to the presentational form and list.
// OnPush works with the signals read in the template to update the UI efficiently.
@Component({
  selector: 'app-order-dashboard',
  standalone: true,
  imports: [OrderListComponent, OrderFormComponent],
  templateUrl: './order-dashboard.component.html',
  styleUrl: './order-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderDashboardComponent {
  // Inject the shared store and expose it to the template for reactive reads.
  readonly store = inject(OrderStoreService);
  // Local UI signals are separate from server-like state: form visibility, selected theme,
  // and the immediately displayed search text.
  readonly showForm = signal(false);
  readonly alternateTheme = signal(false);
  readonly query = signal('');

  // Keep the search input responsive immediately while delegating debounced querying to the store.
  setQuery(query: string): void {
    // Update the visible text first; the store delays and cancels actual requests.
    this.query.set(query);
    this.store.setQuery(query);
  }

  // Open or close the create form. Clear any stale save error from the previous interaction.
  toggleForm(): void {
    this.store.clearMutationError();
    // Invert the current boolean with a functional signal update.
    this.showForm.update(value => !value);
  }

  // Handle the child's cancelled event; discard its form by removing it from the template.
  closeForm(): void {
    this.store.clearMutationError();
    this.showForm.set(false);
  }

  // Handle the child's typed creation event without putting API logic in the form.
  // Await the store's boolean result; leave the form open if saving fails.
  async createOrder(request: CreateOrderRequest): Promise<void> {
    const success = await this.store.createOrder(request);
    if (success) {
      // On success, close the form and clear any search filter so the new order is visible.
      this.showForm.set(false);
      this.setQuery('');
    }
  }

  // Handle a row action by sending the selected order ID and next status to the store.
  async updateStatus(event: { id: string; status: OrderStatus }): Promise<void> {
    await this.store.updateStatus(event.id, event.status);
  }

  // Flip the branding signal; the template updates data-theme and CSS variables change
  // without reimplementing any component styles.
  toggleTheme(): void {
    this.alternateTheme.update(current => !current);
  }
}
