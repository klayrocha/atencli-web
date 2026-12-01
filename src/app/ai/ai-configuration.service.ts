import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { environment } from '../../environments/environment.development';

export interface AiConfigurationPayload {
  mode: 'ASSISTANT' | 'LIMITED_AUTOMATIC';
  tone: string;
  responseLength: 'SHORT' | 'MEDIUM' | 'DETAILED';
  schedulePolicy: 'FOLLOW_CLINIC_HOURS' | 'CUSTOM_SCHEDULE' | 'ALWAYS';
  serviceStartTime: string | null;
  serviceEndTime: string | null;
  activeDays: number[];
  introductionMessage: string | null;
  outsideHoursMessage: string | null;
  allowedTopics: string[];
  handoffTriggers: string[];
}
export interface AiConfiguration extends AiConfigurationPayload {
  enabled: boolean;
  usingDefaults: boolean;
}

/** 'active' quando a IA responde pela clínica; 'unknown' enquanto o status não foi carregado. */
export type AiRuntimeStatus = 'unknown' | 'active' | 'inactive';

/** Mesma regra do backend: a IA só assume conversas quando está ligada e no modo automático. */
export function aiRuntimeStatus(enabled: boolean | null | undefined, mode: string | null | undefined): AiRuntimeStatus {
  return enabled && mode === 'LIMITED_AUTOMATIC' ? 'active' : 'inactive';
}

@Injectable({ providedIn: 'root' })
export class AiConfigurationService {
  private readonly url = `${environment.apiBaseUrl}/api/v1/ai/configuration`;
  /** Status compartilhado (indicador do topo); atualizado a cada leitura ou alteração da IA. */
  readonly runtimeStatus = signal<AiRuntimeStatus>('unknown');
  constructor(private http: HttpClient, private auth: AuthService) {}
  private get options() { return { headers: { Authorization: `Bearer ${this.auth.getToken()}` } }; }
  getConfiguration() { return this.track(firstValueFrom(this.http.get<AiConfiguration>(this.url, this.options))); }
  save(payload: AiConfigurationPayload) { return this.track(firstValueFrom(this.http.put<AiConfiguration>(this.url, payload, this.options))); }
  setEnabled(enabled: boolean) { return this.track(firstValueFrom(this.http.patch<AiConfiguration>(`${this.url}/status`, { enabled }, this.options))); }
  updateRuntimeStatus(enabled: boolean | null | undefined, mode: string | null | undefined) {
    this.runtimeStatus.set(aiRuntimeStatus(enabled, mode));
  }
  private async track(request: Promise<AiConfiguration>) {
    const data = await request;
    this.updateRuntimeStatus(data.enabled, data.mode);
    return data;
  }
}
