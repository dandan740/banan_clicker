import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { UpgradePage } from './upgrade.page';

describe('UpgradePage', () => {
  let component: UpgradePage;
  let fixture: ComponentFixture<UpgradePage>;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(UpgradePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('lists every available upgrade', () => {
    const upgradeCards = fixture.nativeElement.querySelectorAll('.upgrade-card');

    expect(upgradeCards).toHaveLength(3);
    expect(fixture.nativeElement.textContent).toContain('Pěstitelské rukavice');
    expect(fixture.nativeElement.textContent).toContain('Banánovník');
    expect(fixture.nativeElement.textContent).toContain('Malý banánový sad');
  });
});
