import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CatalogService } from '../../catalog/catalog.service';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, ButtonModule],
  templateUrl: './home-page.html',
})
export class HomePage {
  private readonly router = inject(Router);
  protected readonly categories = inject(CatalogService).categories;

  protected openProducts(): void {
    void this.router.navigateByUrl('/products');
  }

  protected openContact(): void {
    void this.router.navigateByUrl('/contact');
  }
}
