import { Routes } from '@angular/router';

const brand = 'Salalah Fertilizer | صلاله الخضراء';

export const routes: Routes = [
  {
    path: '',
    title: `الرئيسية | ${brand}`,
    loadComponent: () => import('./pages/home/home-page').then((page) => page.HomePage),
  },
  {
    path: 'products/:id',
    title: `تفاصيل المنتج | ${brand}`,
    loadComponent: () => import('./pages/products/product-detail-page').then((page) => page.ProductDetailPage),
  },
  {
    path: 'products',
    title: `منتجاتنا | ${brand}`,
    loadComponent: () => import('./pages/products/products-page').then((page) => page.ProductsPage),
  },
  {
    path: 'about',
    title: `عن الشركة | ${brand}`,
    loadComponent: () => import('./pages/about/about-page').then((page) => page.AboutPage),
  },
  {
    path: 'contact',
    title: `تواصل معنا | ${brand}`,
    loadComponent: () => import('./pages/contact/contact-page').then((page) => page.ContactPage),
  },
  {
    path: 'privacy',
    title: `الخصوصية | ${brand}`,
    loadComponent: () => import('./pages/privacy/privacy-page').then((page) => page.PrivacyPage),
  },
  {
    path: '**',
    title: `الصفحة غير موجودة | ${brand}`,
    loadComponent: () => import('./pages/not-found/not-found-page').then((page) => page.NotFoundPage),
  },
];
