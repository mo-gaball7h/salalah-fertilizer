import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { companyLinks } from '../shared/company-links';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  templateUrl: './site-footer.html',
  styleUrl: './site-footer.scss',
})
export class SiteFooter {
  protected readonly companyLinks = companyLinks;
  protected readonly currentYear = new Date().getFullYear();
}
