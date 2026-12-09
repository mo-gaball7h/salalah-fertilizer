import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteChatbot } from './chat/site-chatbot';
import { SiteFooter } from './layout/site-footer';
import { SiteHeader } from './layout/site-header';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SiteHeader, SiteFooter, SiteChatbot],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
