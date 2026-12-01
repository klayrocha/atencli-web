import { Component, Input } from '@angular/core';

/** Título numerado do passo ("3. Serviços") com descrição curta, no mesmo estilo dos passos 1 a 3. */
@Component({
  selector: 'app-wizard-step-title',
  standalone: true,
  template: `
    <div class="step-title-block">
      <h2 class="step-title">{{ step }}. {{ title }}</h2>
      @if (description) { <p class="step-desc">{{ description }}</p> }
    </div>
  `,
  styles: [`
    :host { display: block; margin-bottom: 1.5rem; }
    .step-title { margin: 0 0 0.35rem; color: #1e293b; font-size: 1.35rem; font-weight: 800; letter-spacing: -0.3px; }
    .step-desc { margin: 0; color: #64748b; font-size: 0.875rem; }
  `],
})
export class WizardStepTitleComponent {
  @Input({ required: true }) step!: number;
  @Input({ required: true }) title!: string;
  @Input() description = '';
}
