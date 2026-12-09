import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { companyLinks } from '../../shared/company-links';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  templateUrl: './home-page.html',
})
export class HomePage {
  protected readonly companyLinks = companyLinks;
}
