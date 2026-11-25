import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { environment } from '../../environments/environment.development';

export interface ConversationAssignee { userUuid: string; fullName: string; avatarUrl?: string | null; }
export type ConversationHandler = 'AI' | 'HUMAN' | 'WAITING_HUMAN' | 'CLOSED';
export type ConversationFilter = 'all' | 'mine' | 'waiting';
export interface ApiPage<T> {
  content: T[];
  page: { size: number; number: number; totalElements: number; totalPages: number };
}
export interface ConversationSummary {
  id: number;
  channel?: 'WHATSAPP' | 'INSTAGRAM';
  profileName: string | null;
  stage: string | null;
  updatedAt: string | null;
  lastMessageText: string | null;
  /** The AI handed the conversation to the team and nobody took it yet. */
  waitingForTeam?: boolean;
  handoffReason?: string | null;
  handoffAt?: string | null;
}
export interface ConversationDetail {
  id: number;
  channel?: 'WHATSAPP' | 'INSTAGRAM';
  externalContactId?: string | null;
  profileName: string | null;
  name: string | null;
  email: string | null;
  birthDate: string | null;
  phone: string | null;
  city: string | null;
  profession: string | null;
  preferredContactTime: string | null;
  interestTags: string[];
  origin: string | null;
  stage: string | null;
  assignee: ConversationAssignee | null;
  waitingForTeam?: boolean;
  handoffReason?: string | null;
  handoffAt?: string | null;
  /** Quem responde a conversa agora: a IA, uma pessoa ou a fila aguardando a equipe. */
  handlerType?: ConversationHandler | null;
  /** Conversa aberta, com humano, e IA automática ativa na clínica. */
  aiResumeAvailable?: boolean;
}
export interface ConversationMessage {
  id: number;
  metaMessageId: string | null;
  direction: 'INBOUND' | 'OUTBOUND';
  source: 'CLOUD_API' | 'BUSINESS_APP' | 'HISTORY' | 'INSTAGRAM_API';
  messageType: string;
  textBody: string | null;
  status: string;
  errorText: string | null;
  metaTimestamp: string | null;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class ConversationsService {
  private readonly url = `${environment.apiBaseUrl}/api/v1/whatsapp`;
  constructor(private http: HttpClient, private auth: AuthService) {}
  private get headers() { return { Authorization: `Bearer ${this.auth.getToken()}` }; }

  assignees(): Promise<ConversationAssignee[]> {
    return firstValueFrom(this.http.get<ConversationAssignee[]>(`${this.url}/conversation-assignees`, { headers: this.headers }));
  }
  assign(id: number, assigneeUserUuid: string): Promise<{ assignee: ConversationAssignee; handlerType: string }> {
    return firstValueFrom(this.http.patch<{ assignee: ConversationAssignee; handlerType: string }>(
      `${this.url}/conversations/${id}/assignment`, { assigneeUserUuid }, { headers: this.headers }));
  }
  resumeAi(id: number): Promise<{ assignee: ConversationAssignee | null; handlerType: ConversationHandler }> {
    return firstValueFrom(this.http.post<{ assignee: ConversationAssignee | null; handlerType: ConversationHandler }>(
      `${this.url}/conversations/${id}/resume-ai`, {}, { headers: this.headers }));
  }
  list(filter: ConversationFilter, page = 0): Promise<ApiPage<ConversationSummary>> {
    let params = new HttpParams().set('page', page).set('size', 50);
    if (filter === 'mine') params = params.set('mine', true);
    if (filter === 'waiting') params = params.set('waitingForTeam', true);
    return firstValueFrom(this.http.get<ApiPage<ConversationSummary>>(`${this.url}/conversations`, { headers: this.headers, params }));
  }
  waitingCount(): Promise<number> {
    return firstValueFrom(this.http.get<{ count: number }>(`${this.url}/conversations/waiting-count`, { headers: this.headers }))
      .then(result => result.count);
  }
  detail(id: number): Promise<ConversationDetail> {
    return firstValueFrom(this.http.get<ConversationDetail>(`${this.url}/conversations/${id}`, { headers: this.headers }));
  }
  messages(id: number, page = 0): Promise<ApiPage<ConversationMessage>> {
    return firstValueFrom(this.http.get<ApiPage<ConversationMessage>>(`${this.url}/conversations/${id}/messages`, {
      headers: this.headers, params: new HttpParams().set('page', page).set('size', 100),
    }));
  }
  sendInstagram(to: string, text: string): Promise<ConversationMessage> {
    return firstValueFrom(this.http.post<ConversationMessage>(`${environment.apiBaseUrl}/api/v1/instagram/messages`, { to, text }, { headers: this.headers }));
  }
  send(to: string, text: string): Promise<ConversationMessage> {
    return firstValueFrom(this.http.post<ConversationMessage>(`${this.url}/messages`, { to, text }, { headers: this.headers }));
  }
}
