import { Injectable, signal } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';

export type AppModuleType = 'shop' | 'restaurant' | 'busy' | 'bizflow' | 'clothhub';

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
    if (saved === 'shop' || saved === 'restaurant' || saved === 'busy' || saved === 'clothhub' || saved === 'bizflow') {
      return saved;
    }
    return 'shop';
  }

  private initRouteSync(): void {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      const url = event.urlAfterRedirects || event.url;
      if (url.startsWith('/shop')) {
        this.setModule('shop', false);
      } else if (url.startsWith('/restaurant')) {
        this.setModule('restaurant', false);
      } else if (url.startsWith('/busy')) {
        this.setModule('busy', false);
      } else if (url.startsWith('/cloth-hub')) {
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
      if (module === 'shop') {
        this.router.navigate(['/shop/dashboard']);
      } else if (module === 'restaurant') {
        this.router.navigate(['/restaurant/tables']);
      } else if (module === 'busy') {
        this.router.navigate(['/busy/dashboard']);
      } else if (module === 'clothhub') {
        this.router.navigate(['/cloth-hub/dashboard']);
      } else {
        this.router.navigate(['/dashboard']);
      }
    }
  }

  isShop(): boolean {
    return this.activeModule() === 'shop';
  }

  isRestaurant(): boolean {
    return this.activeModule() === 'restaurant';
  }

  isBusy(): boolean {
    return this.activeModule() === 'busy';
  }

  isClothHub(): boolean {
    return this.activeModule() === 'clothhub';
  }

  isBizFlow(): boolean {
    return this.activeModule() === 'bizflow';
  }

  toggleModule(): void {
    const current = this.activeModule();
    const next: AppModuleType =
      current === 'shop' ? 'restaurant' : current === 'restaurant' ? 'busy' : current === 'busy' ? 'bizflow' : current === 'bizflow' ? 'clothhub' : 'shop';
    this.setModule(next, true);
  }
}
