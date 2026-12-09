import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { companyLinks } from '../../shared/company-links';

@Component({
  selector: 'app-contact-page',
  imports: [RouterLink],
  templateUrl: './contact-page.html',
})
export class ContactPage {
  protected readonly companyLinks = companyLinks;
}
