import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { OrderStatus } from '../../../core/models/order.model';

// Stateless reusable badge. The parent supplies the status, while the template uses
// the status key for styling and the label map for accessible text.
@Component({
  selector: 'app-status-badge',
  standalone: true,
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatusBadgeComponent {
  // Required typed input is a compile-time contract for callers. The definite assignment
  // assertion documents that Angular supplies this input before rendering.
  @Input({ required: true }) status!: OrderStatus;
  // A complete mapping of every OrderStatus to readable display text. Record makes
  // TypeScript check that no status is omitted.
  readonly labels: Record<OrderStatus, string> = {
    pending: 'Pending', in_progress: 'In progress', completed: 'Completed'
  };
}
