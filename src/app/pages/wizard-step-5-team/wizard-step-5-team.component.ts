import { WizardStepTitleComponent } from '../wizard-shared/wizard-step-title.component';
import { ConfigurationChanges } from '../wizard-shared/configuration-changes';
import { WizardStepperComponent } from '../wizard-shared/wizard-stepper.component';
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { planRestrictionMessage } from '../subscription/plan-restriction';
import { PlanAccessService } from '../subscription/plan-access.service';
import { PlanLockNoticeComponent } from '../subscription/plan-lock-notice.component';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { WizardStep, WIZARD_STEPS_DEFAULT } from '../wizard-shared/wizard.models';
import { WizardSummaryComponent } from '../wizard-shared/wizard-summary/wizard-summary.component';
import { AuthService } from '../../auth/auth.service';
import {
  AuthProvider,
  InvitationResponse,
  TeamMemberResponse,
  TeamRole,
  TeamUserStatus,
  WizardService,
} from '../wizard-shared/wizard.service';

export type MemberStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'INVITATION_PENDING'
  | 'EXPIRY60H_EXPIRED'
  | 'CANCATION_CANCELLED';

export type MemberProfile =
  | 'Administrador'
  | 'Gestor'
  | 'Atendente/Recepcionista';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  initials: string;
  avatarColor: string;
  statuses: MemberStatus[];
  profile: MemberProfile;
  role: TeamRole;
  owner: boolean;
  editing: boolean;
}

export interface PendingInvite {
  id: string;
  email: string;
  profile: MemberProfile;
  sentAt: string;
  status: 'INVITATION_PENDING' | 'EXPIRY60H_EXPIRED' | 'CANCATION_CANCELLED';
  role: TeamRole;
  authProvider: AuthProvider;
}

@Component({
  selector: 'app-wizard-step-5-team',
  standalone: true,
  imports: [WizardStepTitleComponent, WizardStepperComponent, CommonModule, FormsModule, RouterModule, WizardSummaryComponent, PlanLockNoticeComponent],
  templateUrl: './wizard-step-5-team.component.html',
  styleUrls: ['./wizard-step-5-team.component.scss'],
})
export class WizardStep5TeamComponent implements OnInit {
  readonly configurationChanges: ConfigurationChanges = new ConfigurationChanges(() => {
    const member = this.members.find(item => item.editing && item.profile !== this.editBuffer.profile);
    const invite = this.showInviteForm() && (this.inviteFullName || this.inviteEmail ||
      this.inviteProfile !== 'Atendente/Recepcionista' || this.inviteAuthProvider !== 'LOCAL');
    return { member: member ? [member.id, this.editBuffer.profile] : null,
      invite: invite ? [this.inviteFullName, this.inviteEmail, this.inviteProfile, this.inviteAuthProvider] : null };
  }, () => this.saveConfiguration());

  async saveConfiguration(): Promise<boolean> {
    if (this.loading() || this.saving()) return false;
    const member = this.members.find(item => item.editing && item.profile !== this.editBuffer.profile);
    if (member && !await this.saveEdit(member)) return false;
    if (this.configurationChanges.hasChanges() && !await this.sendInvite()) return false;
    return !this.configurationChanges.hasChanges();
  }


  loading = signal(true);
  saving = signal(false);
  inviteError = signal('');

  steps: WizardStep[] = WIZARD_STEPS_DEFAULT.map(s => ({
    ...s,
    current: s.id === 5,
    completed: s.id <= 4,
  }));

  profileOptions: MemberProfile[] = [
    'Administrador',
    'Gestor',
    'Atendente/Recepcionista',
  ];

  members: TeamMember[] = [];
  pendingInvites: PendingInvite[] = [];

  // Painel "Convidar"
  showInviteForm = signal(false);
  inviteFullName = '';
  inviteEmail    = '';
  inviteProfile: MemberProfile = 'Atendente/Recepcionista';
  inviteAuthProvider: AuthProvider = 'LOCAL';

  // Accordion convites pendentes
  pendingOpen = signal(false);

  // Edição inline
  editBuffer: Partial<TeamMember> = {};

  togglePendingOpen(): void {
    this.pendingOpen.update(v => !v);
  }

  toggleInviteForm(): void {
    if (this.saving()) return;
    this.inviteError.set('');
    this.showInviteForm.update(v => !v);
    this.inviteFullName = '';
    this.inviteEmail   = '';
    this.inviteProfile = 'Atendente/Recepcionista';
    this.inviteAuthProvider = 'LOCAL';
  }

  async sendInvite(): Promise<boolean> {
    if (this.saving() || !this.inviteFullName.trim() || !this.inviteEmail.trim()) return false;
    this.inviteError.set('');
    this.saving.set(true);
    try {
      await this.wizardService.inviteMember({
        fullName: this.inviteFullName.trim(),
        email: this.inviteEmail.trim(),
        role: this.roleFromProfile(this.inviteProfile),
        authProvider: this.inviteAuthProvider,
        canReceiveConversations: true,
        sendInvitationNow: true,
      });
      this.showInviteForm.set(false);
      this.inviteFullName = '';
      this.inviteEmail = '';
      await this.loadTeam();
      return true;
    } catch (error) {
      const restriction = planRestrictionMessage(error);
      if (restriction) {
        this.inviteError.set(restriction);
        return false;
      }
      const message = error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
        ? error.error.message.trim() : '';
      const translations: Record<string, string> = {
        'Email already registered': 'Usuário já cadastrado com este e-mail.',
        'There is already a pending invitation for this email': 'Já existe um convite pendente para este e-mail.',
        'Too many team invitations. Try again in an hour.':
          'Muitos convites enviados na última hora. Aguarde um pouco e tente novamente.',
      };
      this.inviteError.set(translations[message] || message || (
        error instanceof HttpErrorResponse && error.status === 409
          ? 'Não foi possível enviar o convite: já existe um cadastro ou convite para este e-mail.'
          : 'Não foi possível enviar o convite. Tente novamente.'
      ));
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  startEdit(member: TeamMember): void {
    if (this.isProtectedAdministrator(member)) return;
    this.members.forEach(m => (m.editing = false));
    this.editBuffer = { name: member.name, email: member.email, profile: member.profile };
    member.editing = true;
  }

  async saveEdit(member: TeamMember): Promise<boolean> {
    if (this.isProtectedAdministrator(member)) return false;
    if (!this.editBuffer.profile) return false;
    this.saving.set(true);
    try {
      await this.wizardService.updateTeamMember(member.id, {
        role: this.roleFromProfile(this.editBuffer.profile as MemberProfile),
      });
      member.profile = this.editBuffer.profile;
      member.editing = false;
      this.editBuffer = {};
      await this.loadTeam();
      return true;
    } catch {
      this.inviteError.set('Não foi possível salvar o perfil da equipe. Tente novamente.');
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  async transferOwnership(member: TeamMember): Promise<void> {
    if (this.isProtectedAdministrator(member)) return;
    const reason = window.prompt('Informe o motivo da transferência de propriedade:');
    if (!reason?.trim()) return;

    this.saving.set(true);
    try {
      await this.wizardService.transferOwnership(member.id, reason.trim());
      await this.loadTeam();
    } catch {
      // Erro silenciado — pode adicionar toast aqui no futuro
    } finally {
      this.saving.set(false);
    }
  }

  cancelEdit(member: TeamMember): void {
    member.editing = false;
    this.editBuffer = {};
  }

  async removeMember(id: string): Promise<void> {
    const member = this.members.find(item => item.id === id);
    if (member && this.isProtectedAdministrator(member)) return;
    this.saving.set(true);
    try {
      await this.wizardService.updateTeamMember(id, {
        status: 'DISABLED',
        reason: 'Membro desativado pela gestão da clínica',
      });
      await this.loadTeam();
    } catch {
      // Erro silenciado — pode adicionar toast aqui no futuro
    } finally {
      this.saving.set(false);
    }
  }

  async resendInvite(invite: PendingInvite): Promise<void> {
    this.inviteError.set('');
    this.saving.set(true);
    try {
      await this.wizardService.resendInvitation(invite.id);
      await this.loadTeam();
    } catch (error) {
      const restriction = planRestrictionMessage(error);
      if (restriction) this.inviteError.set(restriction);
    } finally {
      this.saving.set(false);
    }
  }

  async cancelInvite(id: string): Promise<void> {
    this.saving.set(true);
    try {
      await this.wizardService.cancelInvitation(id, 'Convite cancelado pela gestão da clínica');
      await this.loadTeam();
    } catch {
      // Erro silenciado — pode adicionar toast aqui no futuro
    } finally {
      this.saving.set(false);
    }
  }

  private readonly planAccess = inject(PlanAccessService);
  /** Usuários ativos e convites pendentes ocupam vaga do plano, como no backend; null enquanto houver vaga. */
  get seatLock(): string | null {
    const limit = this.planAccess.userLimit();
    if (this.activeCount + this.pendingCount < limit) return null;
    return limit === 1
      ? 'Sem assinatura ativa, apenas o dono da clínica pode acessar o sistema. Assine um plano para convidar a equipe.'
      : `O plano atual permite até ${limit} usuários, contando convites pendentes. Cancele um convite, desative um usuário ou faça o upgrade.`;
  }

  get activeCount(): number   { return this.members.filter(m => m.statuses.includes('ACTIVE')).length; }
  get pendingCount(): number  { return this.pendingInvites.filter(i => i.status === 'INVITATION_PENDING').length; }

  formatDateBr(iso: string): string {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  statusLabel(s: MemberStatus): string {
    const map: Record<MemberStatus, string> = {
      ACTIVE:               'Ativo',
      INACTIVE:             'Inativo',
      INVITATION_PENDING:   'Pendente',
      EXPIRY60H_EXPIRED:    'Expiry60H_EXPIRED',
      CANCATION_CANCELLED:  'CANCATION_CANCELLED',
    };
    return map[s];
  }

  isProtectedAdministrator(member: TeamMember): boolean {
    const loggedEmail = this.authService.currentProfile()?.email?.trim().toLowerCase();
    return member.role === 'ADMIN'
      && !!loggedEmail
      && member.email.trim().toLowerCase() === loggedEmail;
  }

  private async loadTeam(): Promise<void> {
    try {
      const response = await this.wizardService.getTeam();
      this.members = response.members.map(member => this.mapMember(member));
      this.pendingInvites = response.invitations.map(invitation => this.mapInvitation(invitation));
    } catch {
      // Mantém a tela vazia quando a API não estiver disponível.
    } finally {
      this.loading.set(false);
    }
  }

  private mapMember(member: TeamMemberResponse): TeamMember {
    return {
      id: member.userUuid,
      name: member.fullName,
      email: member.email,
      initials: this.initials(member.fullName),
      avatarColor: this.avatarColor(member.userUuid),
      statuses: [this.memberStatus(member.status)],
      profile: this.profileFromRole(member.role),
      role: member.role,
      owner: member.owner,
      editing: false,
    };
  }

  private mapInvitation(invitation: InvitationResponse): PendingInvite {
    return {
      id: invitation.uuid,
      email: invitation.email,
      profile: this.profileFromRole(invitation.role),
      sentAt: invitation.createdAt?.split('T')[0] ?? '',
      status: this.invitationStatus(invitation.status),
      role: invitation.role,
      authProvider: invitation.authProvider,
    };
  }

  private roleFromProfile(profile: MemberProfile): TeamRole {
    return profile === 'Administrador' ? 'ADMIN' : profile === 'Gestor' ? 'MANAGER' : 'ATTENDANT';
  }

  private profileFromRole(role: TeamRole): MemberProfile {
    return role === 'ADMIN' ? 'Administrador' : role === 'MANAGER' ? 'Gestor' : 'Atendente/Recepcionista';
  }

  private memberStatus(status: TeamUserStatus): MemberStatus {
    return status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE';
  }

  private invitationStatus(status: InvitationResponse['status']): PendingInvite['status'] {
    return status === 'PENDING' ? 'INVITATION_PENDING' : status === 'EXPIRED' ? 'EXPIRY60H_EXPIRED' : 'CANCATION_CANCELLED';
  }

  private initials(name: string): string {
    return name.split(' ').filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('');
  }

  private avatarColor(id: string): string {
    const colors = ['#84cc16', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ef4444'];
    const index = [...id].reduce((total, char) => total + char.charCodeAt(0), 0) % colors.length;
    return colors[index];
  }

  constructor(
    private router: Router,
    private wizardService: WizardService,
    private authService: AuthService,
  ) { this.configurationChanges.markSaved(); }

  async ngOnInit(): Promise<void> {
    void this.planAccess.load();
    await this.loadTeam();
  }

  goBack():  void { this.router.navigate(['/wizard-step-4-schedule']); }
  goNext():  void { this.router.navigate(['/wizard-step-6-professionals']); }
  activateService(): void {}
}
