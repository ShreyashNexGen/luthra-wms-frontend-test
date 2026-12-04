import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface Language {
  code: string,
  format: string
}

@Injectable()
export class TranslationService {
  currentLanguage = { code: 'en', format: 'yyyy/MM/dd' };
  private language$$ = new BehaviorSubject<Language>(this.currentLanguage);
  
  language$ = this.language$$.asObservable();

  setLanguage(lang: Language) {
    this.currentLanguage = lang;
    this.language$$.next(this.currentLanguage);
  }
}