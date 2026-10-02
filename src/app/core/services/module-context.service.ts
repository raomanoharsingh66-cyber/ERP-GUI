import { Injectable, signal } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';

export type AppModuleType = 'bizflow' | 'clothhub';

@Injectable({
  providedIn: 'root'
})
export class ModuleContextService {
  private readonly STORAGE_KEY = 'bizflow_active_module';

  activeModule = signal<AppModuleType>(this.getInitialModule());

  constructor(private router: Router) {
    this.initRouteSync();
  }

  private getInitialModule(): AppModuleType {
    const saved = localStorage.getItem(this.STORAGE_KEY) as AppModuleType;
    if (saved === 'clothhub' || saved === 'bizflow') {
      return saved;
    }
    return 'bizflow';
  }

  private initRouteSync(): void {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      const url = event.urlAfterRedirects || event.url;
      if (url.startsWith('/cloth-hub')) {
        this.setModule('clothhub', false);
      } else if (url.startsWith('/dashboard') || url.startsWith('/inventory') || url.startsWith('/sales') || url.startsWith('/purchases') || url.startsWith('/accounts')) {
        this.setModule('bizflow', false);
      }
    });
  }

  setModule(module: AppModuleType, navigate: boolean = true): void {
    this.activeModule.set(module);
    localStorage.setItem(this.STORAGE_KEY, module);

    if (navigate) {
      if (module === 'clothhub') {
        this.router.navigate(['/cloth-hub/dashboard']);
      } else {
        this.router.navigate(['/dashboard']);
      }
    }
  }

  isClothHub(): boolean {
    return this.activeModule() === 'clothhub';
  }

  isBizFlow(): boolean {
    return this.activeModule() === 'bizflow';
  }

  toggleModule(): void {
    const next = this.isClothHub() ? 'bizflow' : 'clothhub';
    this.setModule(next, true);
  }
}
