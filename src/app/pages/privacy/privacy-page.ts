import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { companyLinks } from '../../shared/company-links';

@Component({
  selector: 'app-privacy-page',
  imports: [RouterLink],
  templateUrl: './privacy-page.html',
  styleUrl: './privacy-page.scss',
})
export class PrivacyPage {
  protected readonly companyLinks = companyLinks;
}
