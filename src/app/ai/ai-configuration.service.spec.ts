import { HttpClient } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { AiConfiguration, AiConfigurationService, aiRuntimeStatus } from './ai-configuration.service';

describe('AI runtime status', () => {
  it('is active only when enabled in limited automatic mode', () => {
    expect(aiRuntimeStatus(true, 'LIMITED_AUTOMATIC')).toBe('active');
    expect(aiRuntimeStatus(true, 'ASSISTANT')).toBe('inactive');
    expect(aiRuntimeStatus(false, 'LIMITED_AUTOMATIC')).toBe('inactive');
    expect(aiRuntimeStatus(undefined, null)).toBe('inactive');
  });

  it('tracks the shared status on reads and status changes, and keeps it on failures', async () => {
    const config = { enabled: false, mode: 'LIMITED_AUTOMATIC' } as AiConfiguration;
    const http = jasmine.createSpyObj<HttpClient>('HttpClient', ['get', 'put', 'patch']);
    const service = new AiConfigurationService(http, { getToken: () => 'token' } as unknown as AuthService);
    expect(service.runtimeStatus()).toBe('unknown');

    http.get.and.returnValue(of(config));
    await service.getConfiguration();
    expect(service.runtimeStatus()).toBe('inactive');

    http.patch.and.returnValue(of({ ...config, enabled: true }));
    await service.setEnabled(true);
    expect(service.runtimeStatus()).toBe('active');

    http.patch.and.returnValue(throwError(() => new Error('offline')));
    await expectAsync(service.setEnabled(false)).toBeRejected();
    expect(service.runtimeStatus()).toBe('active');
  });
});
