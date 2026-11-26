import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { AiConfiguration, AiConfigurationService } from '../../ai/ai-configuration.service';
import { SUGGESTED_INTRODUCTION_MESSAGE, SUGGESTED_OUTSIDE_HOURS_MESSAGE, SUGGESTED_TONE, WizardStep7AiComponent } from './wizard-step-7-ai.component';

describe('Wizard AI configuration', () => {
  let component: WizardStep7AiComponent;
  let api: jasmine.SpyObj<AiConfigurationService>;
  let data: AiConfiguration;
  let router: jasmine.SpyObj<Router>;
  beforeEach(async () => {
    api = jasmine.createSpyObj('AiConfigurationService', ['getConfiguration', 'save', 'setEnabled']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    component = new WizardStep7AiComponent(api, { currentProfile: () => ({ roles: ['ADMIN'] }) } as unknown as AuthService, router);
    data = { ...component.model, enabled: false, usingDefaults: true, activeDays: [], serviceStartTime: null, serviceEndTime: null };
    api.getConfiguration.and.resolveTo(data);
    api.save.and.callFake(async payload => ({ ...payload, enabled: false, usingDefaults: false }));
    await component.load();
  });
  it('clears custom scheduling fields and preserves mandatory triggers when saving clinic hours', async () => {
    component.model.activeDays = [1, 2];
    component.model.handoffTriggers = [];
    await component.save();
    const payload = api.save.calls.mostRecent().args[0];
    expect(payload.activeDays).toEqual([]);
    expect(payload.serviceStartTime).toBeNull();
    expect(payload.serviceEndTime).toBeNull();
    expect(payload.handoffTriggers).toEqual(component.requiredTriggers);
    expect(api.setEnabled).not.toHaveBeenCalled();
  });
  it('starts new AI rules in limited automatic mode', () => {
    expect(component.model.mode).toBe('LIMITED_AUTOMATIC');
  });
  it('defaults to always attending even when the API default follows clinic hours', async () => {
    api.getConfiguration.and.resolveTo({ ...data, schedulePolicy: 'FOLLOW_CLINIC_HOURS', usingDefaults: true });
    await component.load();
    expect(component.model.schedulePolicy).toBe('ALWAYS');
    await component.save();
    expect(api.save.calls.mostRecent().args[0].schedulePolicy).toBe('ALWAYS');
  });
  it('preserves the schedule policy when the clinic already saved its choice', async () => {
    api.getConfiguration.and.resolveTo({ ...data, schedulePolicy: 'FOLLOW_CLINIC_HOURS', usingDefaults: false });
    await component.load();
    expect(component.model.schedulePolicy).toBe('FOLLOW_CLINIC_HOURS');
  });
  it('uses limited automatic mode when backend returns default assistant rules', async () => {
    api.getConfiguration.and.resolveTo({ ...data, mode: 'ASSISTANT', usingDefaults: true });
    await component.load();
    expect(component.model.mode).toBe('LIMITED_AUTOMATIC');
  });
  it('normalizes saved assistant rules to limited automatic mode in this wizard', async () => {
    api.getConfiguration.and.resolveTo({ ...data, mode: 'ASSISTANT', usingDefaults: false });
    await component.load();
    await component.save();
    const payload = api.save.calls.mostRecent().args[0];
    expect(component.model.mode).toBe('LIMITED_AUTOMATIC');
    expect(payload.mode).toBe('LIMITED_AUTOMATIC');
  });
  it('rejects empty days and reversed custom times before saving', async () => {
    component.model.schedulePolicy = 'CUSTOM_SCHEDULE';
    await component.save();
    expect(api.save).not.toHaveBeenCalled();
    component.model.activeDays = [1];
    component.model.serviceStartTime = '18:00';
    component.model.serviceEndTime = '08:00';
    await component.save();
    expect(api.save).not.toHaveBeenCalled();
    component.model.serviceEndTime = '19:00';
    await component.save();
    expect(api.save).toHaveBeenCalledTimes(1);
  });
  it('retains edits and paused status when saving fails', async () => {
    api.save.and.rejectWith(new Error('offline'));
    component.model.tone = 'Novo tom';
    component.changed();
    await component.save();
    expect(component.model.tone).toBe('Novo tom');
    expect(component.dirty).toBeTrue();
    expect(component.enabled).toBeFalse();
    expect(component.error).toBeTruthy();
    expect(component.saving).toBeFalse();
  });
  describe('two-step activation with confirm', () => {
    beforeEach(() => api.setEnabled.and.callFake(async enabled => ({ ...data, enabled })));

    it('saves the rules, activates the AI once and shows step 2 without navigating', async () => {
      expect(component.phase).toBe('configure');
      await component.confirm();
      expect(api.save).toHaveBeenCalledTimes(1);
      expect(api.setEnabled).toHaveBeenCalledOnceWith(true);
      expect(component.phase).toBe('activated');
      expect(component.enabled).toBeTrue();
      expect(router.navigate).not.toHaveBeenCalled();
    });
    it('does not activate on load or on plain saves', async () => {
      await component.load();
      await component.save();
      expect(api.setEnabled).not.toHaveBeenCalled();
    });
    it('keeps step 1 without calling activation when validation fails', async () => {
      component.model.tone = '   ';
      await component.confirm();
      expect(api.save).not.toHaveBeenCalled();
      expect(api.setEnabled).not.toHaveBeenCalled();
      expect(component.phase).toBe('configure');
      expect(component.error).toContain('tom de voz');
    });
    it('keeps step 1 without calling activation when saving fails', async () => {
      api.save.and.rejectWith(new Error('offline'));
      await component.confirm();
      expect(api.setEnabled).not.toHaveBeenCalled();
      expect(component.phase).toBe('configure');
      expect(component.error).toBeTruthy();
    });
    it('shows an error, hides step 2 and allows retrying when activation fails', async () => {
      api.setEnabled.and.rejectWith(new HttpErrorResponse({ status: 500 }));
      await component.confirm();
      expect(component.phase).toBe('configure');
      expect(component.error).toContain('não foi possível ativar a IA');
      expect(component.activating).toBeFalse();
      api.setEnabled.and.callFake(async enabled => ({ ...data, enabled }));
      await component.confirm();
      expect(component.phase).toBe('activated');
      expect(component.error).toBe('');
    });
    it('treats an activation response that is still disabled as a failure', async () => {
      api.setEnabled.and.resolveTo({ ...data, enabled: false });
      await component.confirm();
      expect(component.phase).toBe('configure');
      expect(component.error).toBeTruthy();
    });
    it('ignores repeated clicks while finishing', async () => {
      let finish!: (value: AiConfiguration) => void;
      api.save.and.returnValue(new Promise(resolve => { finish = resolve; }));
      const first = component.confirm();
      await component.confirm();
      finish(data);
      await first;
      expect(api.save).toHaveBeenCalledTimes(1);
      expect(api.setEnabled).toHaveBeenCalledTimes(1);
    });
    it('keeps the AI enabled when the user does nothing on step 2', async () => {
      await component.confirm();
      await component.goToReview();
      expect(api.setEnabled).toHaveBeenCalledOnceWith(true);
      expect(router.navigate).toHaveBeenCalledOnceWith(['/wizard-step-9-review']);
    });
    it('calls the deactivation endpoint when the user turns the AI off on step 2', async () => {
      await component.confirm();
      await component.toggleAi();
      expect(api.setEnabled.calls.mostRecent().args).toEqual([false]);
      expect(component.enabled).toBeFalse();
      expect(component.phase).toBe('activated');
    });
    it('keeps the AI enabled and shows an error when deactivation fails', async () => {
      await component.confirm();
      api.setEnabled.and.rejectWith(new HttpErrorResponse({ status: 500 }));
      await component.toggleAi();
      expect(component.enabled).toBeTrue();
      expect(component.error).toBeTruthy();
    });
    it('blocks Continuar until the user confirms', async () => {
      expect(component.canContinue).toBeFalse();
      await component.goToReview();
      expect(router.navigate).not.toHaveBeenCalled();
      await component.confirm();
      expect(component.canContinue).toBeTrue();
    });
    it('lets the user go back to the rules tab and still continue without new edits', async () => {
      await component.confirm();
      component.backToConfiguration();
      expect(component.phase).toBe('configure');
      expect(component.canContinue).toBeTrue();
      await component.goToReview();
      expect(router.navigate).toHaveBeenCalledOnceWith(['/wizard-step-9-review']);
    });
    it('requires a new confirmation after editing the rules, without activating again', async () => {
      await component.confirm();
      await component.toggleAi();
      expect(component.enabled).toBeFalse();
      component.backToConfiguration();
      component.model.tone = 'Direto';
      component.changed();
      expect(component.canContinue).toBeFalse();
      component.showReady();
      expect(component.phase).toBe('configure');
      await component.confirm();
      expect(api.save).toHaveBeenCalledTimes(2);
      expect(api.setEnabled.calls.allArgs()).toEqual([[true], [false]]);
      expect(component.phase).toBe('activated');
      expect(component.canContinue).toBeTrue();
    });
    it('does not open step 2 from the tab before confirming', () => {
      component.showReady();
      expect(component.phase).toBe('configure');
    });
    it('only toggles or reviews from step 2 after confirming', async () => {
      await component.toggleAi();
      await component.goToReview();
      expect(api.setEnabled).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });
  });
  it('prefills tone and messages with suggested texts while the clinic has no saved rules', async () => {
    api.getConfiguration.and.resolveTo({ ...data, tone: 'Acolhedor e profissional', introductionMessage: null, outsideHoursMessage: 'Padrão', usingDefaults: true });
    await component.load();
    expect(component.model.tone).toBe(SUGGESTED_TONE);
    expect(component.model.introductionMessage).toBe(SUGGESTED_INTRODUCTION_MESSAGE);
    expect(component.model.outsideHoursMessage).toBe(SUGGESTED_OUTSIDE_HOURS_MESSAGE);
    expect(component.dirty).toBeFalse();
  });
  it('keeps the texts the clinic already saved', async () => {
    api.getConfiguration.and.resolveTo({ ...data, tone: 'Direto', introductionMessage: null, outsideHoursMessage: 'Voltamos às 8h.', usingDefaults: false });
    await component.load();
    expect(component.model.tone).toBe('Direto');
    expect(component.model.introductionMessage).toBe('');
    expect(component.model.outsideHoursMessage).toBe('Voltamos às 8h.');
  });
});
