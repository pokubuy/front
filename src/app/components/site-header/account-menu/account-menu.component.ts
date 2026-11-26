import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthSessionService } from '../../../services/auth-session.service';
import { IconComponent } from '../../icon/icon.component';

@Component({
  selector: 'app-account-menu',
  imports: [RouterLink, IconComponent],
  templateUrl: './account-menu.component.html',
  styleUrl: './account-menu.component.scss',
  host: {
    '(document:click)': 'closeIfOutside($event.target)',
    '(focusout)': 'closeIfOutside($event.relatedTarget)',
  },
})
export class AccountMenuComponent {
  protected readonly session = inject(AuthSessionService);
  private readonly disclosure = viewChild.required<ElementRef<HTMLDetailsElement>>('disclosure');

  protected closeIfOutside(target: EventTarget | null): void {
    const menu = this.disclosure().nativeElement;
    if (menu.open && target instanceof Node && !menu.contains(target)) menu.open = false;
  }
}
