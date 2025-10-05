import { Routes } from '@angular/router';
import { Documents } from './pages/documents/documents';
import { Users } from './pages/users/users';

export const routes: Routes = [
  // { path: '', pathMatch: 'full', redirectTo: '/welcome' },
  // { path: '', loadChildren: () => import('./pages/welcome/welcome.routes').then(m => m.WELCOME_ROUTES) }
  { path: '', component: Documents },
  {path: 'users', component: Users}
];
