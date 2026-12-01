import { WizardStepTitleComponent } from '../wizard-shared/wizard-step-title.component';
import { ConfigurationWelcomeComponent } from '../wizard-shared/configuration-welcome.component';
import { Optional } from '@angular/core';
import { OnboardingProgressService } from '../wizard-shared/onboarding-progress.service';
import { ConfigurationChanges } from '../wizard-shared/configuration-changes';
import { WizardStepperComponent } from '../wizard-shared/wizard-stepper.component';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { AiConfiguration, AiConfigurationPayload, AiConfigurationService } from '../../ai/ai-configuration.service';
import { WIZARD_STEPS_DEFAULT } from '../wizard-shared/wizard.models';
import { WizardSummaryComponent } from '../wizard-shared/wizard-summary/wizard-summary.component';

/** Textos sugeridos para clínicas que ainda não salvaram regras próprias da IA. */
export const SUGGESTED_TONE = 'Acolhedor, empático e profissional, com linguagem simples e respeitosa';
export const SUGGESTED_INTRODUCTION_MESSAGE = 'Olá! Sou a assistente virtual da clínica e estou aqui para ajudar você. '
  + 'Posso tirar dúvidas sobre nossos serviços, horários e localização, e também ajudar a agendar sua consulta. '
  + 'Se preferir falar com alguém da nossa equipe, é só me avisar. Como posso ajudar?';
export const AI_ENABLED_MESSAGE = 'Para facilitar sua vida, já deixamos a IA habilitada. Assim que a configuração terminar, '
  + 'a IA vai responder em nome da clínica a qualquer pessoa que interagir com o número.';
export const SUGGESTED_OUTSIDE_HOURS_MESSAGE = 'Olá! Agradecemos o seu contato. No momento estamos fora do horário de atendimento, '
  + 'mas sua mensagem foi recebida e nossa equipe responderá assim que retornarmos. '
  + 'Em caso de urgência ou emergência, procure o pronto-socorro mais próximo ou ligue para o SAMU (192).';

@Component({
  selector: 'app-wizard-step-7-ai',
  standalone: true,
  imports: [WizardStepTitleComponent, ConfigurationWelcomeComponent, WizardStepperComponent, CommonModule, FormsModule, RouterLink, WizardSummaryComponent],
  templateUrl: './wizard-step-7-ai.component.html',
  styleUrls: ['./wizard-step-7-ai.component.scss'],
})
export class WizardStep7AiComponent implements OnInit {
  readonly configurationChanges: ConfigurationChanges = new ConfigurationChanges(() => this.model, async () => {
    await this.save();
    return !this.error && !this.configurationChanges.hasChanges();
  });
  private readonly automaticMode: AiConfigurationPayload['mode'] = 'LIMITED_AUTOMATIC';
  steps = WIZARD_STEPS_DEFAULT.map(step => ({ ...step, current: step.id === 9, completed: step.id < 9 }));
  readonly topics = [
    ['SERVICES', 'Serviços e procedimentos', 'Somente informações cadastradas.'],
    ['PRICES', 'Preços', 'Somente valores existentes na clínica. Desmarcado, a IA não informa valores e diz que a equipe passa o preço no atendimento.'],
    ['BUSINESS_HOURS', 'Horários', 'Expediente, intervalos e dias sem atendimento.'],
    ['ADDRESS', 'Endereço', 'Localização cadastrada da clínica.'],
    ['HEALTH_PLANS', 'Planos de saúde', 'Somente convênios confirmados.'],
  ];
  readonly requiredTriggers = ['HUMAN_REQUEST', 'MEDICAL_QUESTION', 'PAIN_OR_URGENCY', 'MODEL_ERROR'];
  readonly triggers = [
    ['HUMAN_REQUEST', 'Pedido para falar com uma pessoa', 'Quando o contato pedir atendimento humano.'],
    ['MEDICAL_QUESTION', 'Pergunta médica', 'Diagnóstico, prescrição, exames ou tema sensível.'],
    ['PAIN_OR_URGENCY', 'Dor ou urgência', 'Situação que pode precisar de atenção rápida.'],
    ['COMPLAINT', 'Reclamação', 'Insatisfação com serviço ou atendimento.'],
    ['IRRITATION_OR_REPETITION', 'Irritação ou repetição', 'Contato irritado ou conversa sem avanço.'],
    ['MISSING_INFORMATION', 'Informação não cadastrada', 'A base não possui uma resposta segura.'],
    ['LOW_CONFIDENCE', 'Baixa confiança', 'A IA não tem segurança suficiente para responder.'],
    ['OUT_OF_SCOPE', 'Fora do escopo', 'Assunto não atendido pela clínica.'],
    ['OUT_OF_POLICY_NEGOTIATION', 'Negociação fora da regra', 'Exceções de preço ou condição comercial.'],
    ['MODEL_ERROR', 'Erro da IA', 'Não foi possível produzir uma resposta segura.'],
  ];
  readonly days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  model: AiConfigurationPayload = {
    mode: this.automaticMode, tone: SUGGESTED_TONE, responseLength: 'SHORT',
    schedulePolicy: 'ALWAYS', serviceStartTime: '07:00', serviceEndTime: '22:00',
    activeDays: [1, 2, 3, 4, 5], introductionMessage: SUGGESTED_INTRODUCTION_MESSAGE, outsideHoursMessage: SUGGESTED_OUTSIDE_HOURS_MESSAGE,
    allowedTopics: [], handoffTriggers: [...this.requiredTriggers],
  };
  /** Etapa 1: somente as regras. Etapa 2: IA já ativada, com opção de desativar. */
  phase: 'configure' | 'activated' = 'configure';
  /** Regras confirmadas nesta visita; sem isso o Continuar fica bloqueado. */
  confirmed = false;
  /** A ativação é chamada uma única vez por visita, no primeiro Confirmar bem-sucedido. */
  private activationDone = false;
  readonly enabledMessage = AI_ENABLED_MESSAGE;
  enabled = false;
  loading = false;
  saving = false;
  activating = false;
  updating = false;
  loaded = false;
  dirty = false;
  error = '';
  success = '';
  constructor(private api: AiConfigurationService, private auth: AuthService, private router: Router, @Optional() private readonly progress?: OnboardingProgressService) {}
  get canManage() { return (this.auth.currentProfile()?.roles ?? []).some(role => role === 'ADMIN' || role === 'MANAGER'); }
  get busy() { return this.loading || this.saving || this.activating || this.updating; }
  ngOnInit() { if (this.canManage) void this.load(); }

  async load() {
    if (this.busy) return;
    this.loading = true;
    this.error = '';
    try { this.fill(await this.api.getConfiguration()); }
    catch (error) { this.error = this.errorMessage(error); }
    finally { this.loading = false; }
  }
  private fill(data: AiConfiguration) {
    // Sem regras salvas, o formulário já vem com os textos sugeridos; regras salvas são mantidas como estão.
    const suggested = data.usingDefaults;
    this.model = {
      mode: this.automaticMode, tone: suggested ? SUGGESTED_TONE : data.tone, responseLength: data.responseLength,
      schedulePolicy: suggested ? 'ALWAYS' : data.schedulePolicy,
      serviceStartTime: data.serviceStartTime?.slice(0, 5) || '07:00',
      serviceEndTime: data.serviceEndTime?.slice(0, 5) || '22:00',
      activeDays: [...data.activeDays],
      introductionMessage: suggested ? SUGGESTED_INTRODUCTION_MESSAGE : data.introductionMessage || '',
      outsideHoursMessage: suggested ? SUGGESTED_OUTSIDE_HOURS_MESSAGE : data.outsideHoursMessage || '',
      allowedTopics: [...data.allowedTopics],
      handoffTriggers: [...new Set([...data.handoffTriggers, ...this.requiredTriggers])],
    };
    this.enabled = data.enabled;
    this.loaded = true;
    this.dirty = false;
    this.configurationChanges.markSaved();
    this.steps = this.steps.map(step => step.id === 9 ? { ...step, completed: !data.usingDefaults } : step);
  }
  changed() { this.dirty = true; this.success = ''; this.confirmed = false; }
  get canContinue() { return this.confirmed && !this.dirty && !this.busy; }
  toggleOption(key: 'allowedTopics' | 'handoffTriggers', value: string, checked: boolean) {
    if (key === 'handoffTriggers' && this.requiredTriggers.includes(value)) return;
    this.model[key] = checked ? [...new Set([...this.model[key], value])] : this.model[key].filter(item => item !== value);
    this.changed();
  }
  toggleDay(day: number, checked: boolean) {
    this.model.activeDays = checked ? [...new Set([...this.model.activeDays, day])] : this.model.activeDays.filter(item => item !== day);
    this.changed();
  }
  async save() {
    if (this.busy || !this.loaded || !this.canManage) return;
    this.error = ''; this.success = '';
    const custom = this.model.schedulePolicy === 'CUSTOM_SCHEDULE';
    if (!this.model.tone.trim() || this.model.tone.length > 80) { this.error = 'Informe um tom de voz com até 80 caracteres.'; return; }
    if (custom && (!this.model.activeDays.length || !this.model.serviceStartTime || !this.model.serviceEndTime || this.model.serviceStartTime >= this.model.serviceEndTime)) {
      this.error = 'Selecione pelo menos um dia e um horário de término posterior ao início.'; return;
    }
    if ((this.model.introductionMessage?.length ?? 0) > 500 || (this.model.outsideHoursMessage?.length ?? 0) > 500) {
      this.error = 'As mensagens devem ter até 500 caracteres.'; return;
    }
    const payload: AiConfigurationPayload = {
      ...this.model, mode: this.automaticMode, tone: this.model.tone.trim(),
      serviceStartTime: custom ? this.model.serviceStartTime : null,
      serviceEndTime: custom ? this.model.serviceEndTime : null,
      activeDays: custom ? [...this.model.activeDays] : [],
      introductionMessage: this.model.introductionMessage?.trim() || null,
      outsideHoursMessage: this.model.outsideHoursMessage?.trim() || null,
      handoffTriggers: [...new Set([...this.model.handoffTriggers, ...this.requiredTriggers])],
    };
    this.saving = true;
    try { this.fill(await this.api.save(payload)); this.success = 'Regras da IA salvas com sucesso.'; }
    catch (error) { this.error = this.errorMessage(error); }
    finally { this.saving = false; }
  }
  /** Confirmar da Etapa 1: salva as regras, ativa a IA (uma única vez) e só então mostra a Etapa 2. */
  async confirm() {
    if (this.busy || !this.loaded || !this.canManage) return;
    await this.save();
    if (this.error) return;
    this.success = '';
    if (!this.activationDone) {
      this.activating = true;
      try {
        const data = await this.api.setEnabled(true);
        this.enabled = data.enabled;
        if (!this.enabled) throw new Error('AI not enabled');
        this.activationDone = true;
      } catch (error) {
        this.error = this.activationErrorMessage(error);
        return;
      } finally { this.activating = false; }
    }
    this.confirmed = true;
    this.phase = 'activated';
  }
  showReady() {
    if (this.busy || !this.confirmed || this.dirty) return;
    this.error = '';
    this.phase = 'activated';
  }
  /** Etapa 2: liga ou desliga a IA. Sem interação, ela permanece ativada. */
  async toggleAi() {
    if (this.busy || this.phase !== 'activated' || !this.canManage) return;
    this.updating = true; this.error = ''; this.success = '';
    try {
      const data = await this.api.setEnabled(!this.enabled);
      this.enabled = data.enabled;
      this.success = this.enabled ? 'IA ativada novamente.' : 'IA desativada. Sua equipe responderá as conversas.';
    } catch (error) { this.error = this.errorMessage(error); }
    finally { this.updating = false; }
  }
  backToConfiguration() {
    if (this.busy) return;
    this.error = ''; this.success = '';
    this.phase = 'configure';
  }
  async goToReview() {
    if (!this.canContinue) return;
    await this.router.navigate(['/wizard-step-9-review']);
  }
  private activationErrorMessage(error: unknown) {
    if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 403)) return this.errorMessage(error);
    return 'Suas configurações foram salvas, mas não foi possível ativar a IA. Tente novamente.';
  }
  private errorMessage(error: unknown) {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) return 'Sua sessão expirou. Entre novamente.';
      if (error.status === 403) return 'Somente administradores e gestores podem configurar a IA.';
      if (error.status === 400) return 'Revise os campos e horários informados e tente novamente.';
    }
    return 'Não foi possível acessar a configuração da IA. Tente novamente.';
  }
}
