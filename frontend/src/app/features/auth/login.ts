import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html'
})
export class Login {
  private authService = inject(AuthService);

  username = '';
  email = '';
  password = '';
  readonly errorMessage = signal<string | null>(null);

  loginSuccess = output<void>();

  get canRegister(): boolean {
    return this.username.trim().length > 0 && this.email.trim().length > 0 && this.password.trim().length > 0;
  }

  get canLogin(): boolean {
    return this.email.trim().length > 0 && this.password.trim().length > 0;
  }

  register(): void {
    if (!this.canRegister) {
      this.errorMessage.set('Username, email and password are required.');
      return;
    }
    this.errorMessage.set(null);
    this.authService.register(this.username, this.email, this.password).subscribe({
      next: () => this.loginSuccess.emit(),
      error: (err) => this.errorMessage.set(err.error?.message ?? 'Registration failed.')
    });
  }

  login(): void {
    if (!this.canLogin) {
      this.errorMessage.set('Email and password are required.');
      return;
    }
    this.errorMessage.set(null);
    this.authService.login(this.email, this.password).subscribe({
      next: () => this.loginSuccess.emit(),
      error: (err) => this.errorMessage.set(err.error?.message ?? 'Login failed.')
    });
  }
}