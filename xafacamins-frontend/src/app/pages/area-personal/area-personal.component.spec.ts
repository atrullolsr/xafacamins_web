import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AreaPersonalComponent as AreaPersonal } from './area-personal.component';

describe('AreaPersonal', () => {
  let component: AreaPersonal
  let fixture: ComponentFixture<AreaPersonal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AreaPersonal],
    }).compileComponents();

    fixture = TestBed.createComponent(AreaPersonal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
