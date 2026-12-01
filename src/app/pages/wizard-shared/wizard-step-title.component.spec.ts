import { TestBed } from '@angular/core/testing';
import { WizardStepTitleComponent } from './wizard-step-title.component';

describe('WizardStepTitleComponent', () => {
  it('renders the numbered title and the short description', () => {
    const fixture = TestBed.createComponent(WizardStepTitleComponent);
    fixture.componentRef.setInput('step', 4);
    fixture.componentRef.setInput('title', 'Horários');
    fixture.componentRef.setInput('description', 'Defina os dias e horários.');
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('h2.step-title')?.textContent?.trim()).toBe('4. Horários');
    expect(element.querySelector('p.step-desc')?.textContent?.trim()).toBe('Defina os dias e horários.');
  });

  it('omits the description paragraph when none is given', () => {
    const fixture = TestBed.createComponent(WizardStepTitleComponent);
    fixture.componentRef.setInput('step', 10);
    fixture.componentRef.setInput('title', 'Revisar');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('p.step-desc')).toBeNull();
  });
});
