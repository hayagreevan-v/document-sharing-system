import { Routes } from '@angular/router';
import { Welcome } from './welcome';
import { Documents } from '../documents/documents';

export const WELCOME_ROUTES: Routes = [
  { path: '', component: Documents },
];
