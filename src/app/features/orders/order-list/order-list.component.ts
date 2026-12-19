// Component to render order records and emit status changes

import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { TitleOrder, OrderStatus } from '../../../core/models/order.model';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

// Presentational list: receives data and mutation state, formats rows and emits actions.
// It does not fetch data or modify the service; the dashboard coordinates those operations.
@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [DatePipe, StatusBadgeComponent],
  templateUrl: './order-list.component.html',
  styleUrl: './order-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderListComponent {
  // Require the parent to provide the list; mark the array read-only to discourage mutation.
  @Input({ required: true }) orders: readonly TitleOrder[] = [];
  // Disable row actions during an existing mutation.
  @Input() saving = false;
  // Typed event tells the parent which order and next status the user requested.
  @Output() statusChanged = new EventEmitter<{ id: string; status: OrderStatus }>();

  // Advance pending to in_progress or in_progress to completed. Completed orders are
  // terminal; the service validates transitions independently because UI checks alone are insufficient.
  advanceStatus(order: TitleOrder): void {
    // Reject clicks during a write or on a completed order.
    if (order.status === 'completed' || this.saving) return;
    // Emit intent rather than mutating the input object or calling the API directly.
    this.statusChanged.emit({
      id: order.id,
      status: order.status === 'pending' ? 'in_progress' : 'completed'
    });
  }
}
