import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './shared/components/navbar/navbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, Navbar],
  template: `
    <app-navbar />
    <main>
      <router-outlet />
    </main>
    <footer class="app-footer">
      <div class="container footer-inner">
        <span><strong>ThinkAgain</strong> — Think independently. Challenge your mind.</span>
        <span class="footer-note">Progress saved locally in your browser.</span>
      </div>
    </footer>
  `,
  styleUrl: './app.component.scss',
})
export class App {}
