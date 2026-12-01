import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../auth/auth.service';
import { AiConfigurationService, AiRuntimeStatus } from '../../ai/ai-configuration.service';
import { DashboardHomeService } from '../../pages/dashboard/dashboard-home.service';
import { TopbarComponent } from './topbar.component';

describe('Topbar AI status', () => {
  let ai: { runtimeStatus: ReturnType<typeof signal<AiRuntimeStatus>>; getConfiguration: jasmine.Spy };
  let home: { clinicName: ReturnType<typeof signal<string | null>>; getHome: jasmine.Spy };
  const create = (roles: string[]) => {
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { currentProfile: () => ({ roles }), currentUser: () => null } },
        { provide: AiConfigurationService, useValue: ai },
        { provide: DashboardHomeService, useValue: home },
      ],
    });
    return TestBed.runInInjectionContext(() => new TopbarComponent());
  };
  beforeEach(() => {
    ai = { runtimeStatus: signal<AiRuntimeStatus>('unknown'), getConfiguration: jasmine.createSpy().and.resolveTo({}) };
    home = { clinicName: signal<string | null>(null), getHome: jasmine.createSpy().and.resolveTo({}) };
  });

  it('loads the AI configuration for managers', () => {
    const topbar = create(['MANAGER']);
    topbar.ngOnInit();
    expect(ai.getConfiguration).toHaveBeenCalledTimes(1);
    expect(home.getHome).not.toHaveBeenCalled();
  });

  it('uses the home status for attendants, who cannot read the AI configuration', () => {
    const topbar = create(['ATTENDANT']);
    topbar.ngOnInit();
    expect(home.getHome).toHaveBeenCalledTimes(1);
    expect(ai.getConfiguration).not.toHaveBeenCalled();
  });

  it('throttles refreshes when the window regains focus', () => {
    const topbar = create(['ADMIN']);
    topbar.ngOnInit();
    topbar.refreshAiStatus();
    expect(ai.getConfiguration).toHaveBeenCalledTimes(1);
  });

  it('describes the current status for the tooltip', () => {
    const topbar = create(['ADMIN']);
    ai.runtimeStatus.set('active');
    expect(topbar.aiTooltip()).toContain('respondendo pela clínica');
    ai.runtimeStatus.set('inactive');
    expect(topbar.aiTooltip()).toContain('Clique para configurar');
  });
});
