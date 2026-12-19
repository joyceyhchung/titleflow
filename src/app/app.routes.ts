import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'orders',
    pathMatch: 'full'
  },
  {
    path: 'orders',
    loadComponent: () =>
      import(
        './features/orders/order-dashboard/order-dashboard.component'
        ).then(module => module.OrderDashboardComponent)
  },
  {
    path: '**',
    redirectTo: 'orders'
  }
];
