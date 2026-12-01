import { Component, computed, inject, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AvatarModule } from 'primeng/avatar';
import { BadgeModule } from 'primeng/badge';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from '../../auth/auth.service';
import { UserPanelComponent } from '../user-panel/user-panel.component';
import { DashboardHomeService } from '../../pages/dashboard/dashboard-home.service';
import { AiConfigurationService } from '../../ai/ai-configuration.service';

/** Intervalo mínimo entre consultas do status da IA ao voltar para a janela. */
const AI_STATUS_REFRESH_MS = 60_000;

interface Clinic {
  id: string;
  name: string;
}

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterLink, AvatarModule, BadgeModule, TooltipModule, UserPanelComponent],
  template: `
    <!-- Drawer lateral de perfil -->
    <app-user-panel *ngIf="userPanelOpen" (close)="userPanelOpen = false"></app-user-panel>

    <header class="topbar">

      <!-- Left: clinic selector dropdown -->
      <div class="topbar-left">
        <button type="button" class="mobile-menu-toggle" (click)="menuToggle.emit()" [attr.aria-expanded]="menuOpen" aria-controls="main-navigation" [attr.aria-label]="menuOpen ? 'Fechar menu' : 'Abrir menu'">
          <i class="pi pi-bars" aria-hidden="true"></i>
        </button>
        <div class="clinic-selector">
          <div class="clinic-dot"></div>
          <span class="clinic-name">{{ clinicName() }}</span>
        </div>
      </div>

      <!-- Center: date -->
      <div class="topbar-center">
        <div class="date-picker">
          <i class="pi pi-calendar"></i>
          <span>{{ todayLabel }}</span>
          <i class="pi pi-chevron-down"></i>
        </div>
      </div>

      <!-- Right: search, notifications, user -->
      <div class="topbar-right">
        <!--div class="search-box">
          <i class="pi pi-search"></i>
          <span class="search-text">Buscar</span>
          <kbd>⌘ K</kbd>
        </div -->

        <!-- button class="icon-btn" pTooltip="Notificações" tooltipPosition="bottom">
          <i class="pi pi-bell"></i>
          <span class="notif-badge">0</span>
        </button -->

        <a *ngIf="aiStatus() !== 'unknown'" class="ai-status" [class.on]="aiStatus() === 'active'"
          [routerLink]="canManageAi() ? '/ia' : null" [class.static]="!canManageAi()"
          [pTooltip]="aiTooltip()" tooltipPosition="bottom" [attr.aria-label]="aiTooltip()">
          <i class="pi pi-power-off" aria-hidden="true"></i>
          <span class="ai-status-text">{{ aiStatus() === 'active' ? 'IA em atendimento' : 'IA desativada' }}</span>
        </a>

        <div class="user-menu" (click)="toggleUserMenu(); $event.stopPropagation()" [class.open]="userMenuOpen">
          <p-avatar
            [label]="userInitials()"
            shape="circle"
            [style]="{'background-color': '#84cc16', 'color': '#fff', 'font-weight': '700', 'font-size': '0.8rem'}">
          </p-avatar>
          <span class="user-name">{{ userName() }}</span>
          <i class="pi pi-chevron-down"></i>

          <!-- Dropdown do usuário -->
          <div class="user-dropdown" *ngIf="userMenuOpen" (click)="$event.stopPropagation()">
            <div class="user-dropdown-header">
              <p-avatar
                [label]="userInitials()"
                shape="circle"
                size="large"
                [style]="{'background-color': '#84cc16', 'color': '#fff', 'font-weight': '700'}">
              </p-avatar>
              <div>
                <div class="user-dropdown-name">{{ userName() }}</div>
                <div class="user-dropdown-email">{{ userEmail() }}</div>
              </div>
            </div>
            <div class="user-dropdown-divider"></div>
            <button class="user-dropdown-item" (click)="openUserPanel()">
              <i class="pi pi-user"></i>
              Minha conta
            </button>
            <button class="user-dropdown-item user-dropdown-item--danger" (click)="logout()">
              <i class="pi pi-sign-out"></i>
              Sair
            </button>
          </div>
        </div>
      </div>
    </header>
  `,
  styleUrls: ['./topbar.component.scss'],
  host: {
    '(document:click)': 'onDocumentClick()',
    '(window:focus)': 'refreshAiStatus()'
  }
})
export class TopbarComponent implements OnInit {
  @Input() menuOpen = false;
  @Output() menuToggle = new EventEmitter<void>();

  userMenuOpen   = false;
  clinicMenuOpen = false;
  userPanelOpen  = false;


  private auth = inject(AuthService);
  private dashboardHome = inject(DashboardHomeService);
  private ai = inject(AiConfigurationService);
  private lastAiRefresh = 0;

  readonly aiStatus = this.ai.runtimeStatus;
  readonly canManageAi = computed(() =>
    (this.auth.currentProfile()?.roles ?? []).some(role => role === 'ADMIN' || role === 'MANAGER')
  );
  readonly aiTooltip = computed(() => {
    if (this.aiStatus() === 'active') return 'A IA está respondendo pela clínica.';
    return this.canManageAi()
      ? 'A IA não está respondendo. Clique para configurar.'
      : 'A IA não está respondendo. Fale com um administrador para ativá-la.';
  });

  ngOnInit(): void { this.refreshAiStatus(true); }

  /** Gestores consultam a configuração da IA; demais perfis usam o status da tela inicial. */
  refreshAiStatus(force = false): void {
    const now = Date.now();
    if (!force && now - this.lastAiRefresh < AI_STATUS_REFRESH_MS) return;
    this.lastAiRefresh = now;
    const request = this.canManageAi() ? this.ai.getConfiguration() : this.dashboardHome.getHome();
    request.catch(() => { /* Sem status confiável, o indicador continua como estava. */ });
  }

  clinics: Clinic[] = [
    { id: 'current', name: '' }
  ];

  selectedClinic: Clinic = this.clinics[0];

  readonly clinicName = computed(() =>
    this.dashboardHome.clinicName() ?? 'Clínica'
  );

  readonly userName  = computed(() =>
    this.auth.currentProfile()?.fullName ?? this.auth.currentUser()?.name ?? 'Usuário'
  );
  readonly userEmail = computed(() =>
    this.auth.currentProfile()?.email ?? this.auth.currentUser()?.email ?? ''
  );
  readonly userInitials = computed(() => {
    const name = this.auth.currentProfile()?.fullName ?? this.auth.currentUser()?.name ?? 'U';
    return name.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase();
  });

  get todayLabel(): string {
    const now = new Date();
    const formatted = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    return `Hoje, ${formatted.charAt(0).toUpperCase() + formatted.slice(1)}`;
  }

  toggleClinicMenu(): void {
    this.clinicMenuOpen = !this.clinicMenuOpen;
    this.userMenuOpen = false;
  }

  selectClinic(clinic: Clinic): void {
    this.selectedClinic = clinic;
    this.clinicMenuOpen = false;
  }

  toggleUserMenu(): void {
    this.userMenuOpen = !this.userMenuOpen;
    this.clinicMenuOpen = false;
  }

  openUserPanel(): void {
    this.userMenuOpen = false;
    this.userPanelOpen = true;
  }

  onDocumentClick(): void {
    this.userMenuOpen   = false;
    this.clinicMenuOpen = false;
  }

  logout(): void {
    this.userMenuOpen = false;
    this.auth.logout();
  }
}
