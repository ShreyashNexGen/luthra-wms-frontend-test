import { Pipe, PipeTransform, ChangeDetectorRef } from '@angular/core';
import { formatDate } from '@angular/common';
import { TranslationService } from './../core/services/common/translation.service';

@Pipe({
    name: 'dateLocale',
    pure: false
})
export class DateLocalePipe implements PipeTransform {
  constructor(private translation: TranslationService) {}

  transform(date: Date, format: string): string {
    return formatDate(
      date,
      format || this.translation.currentLanguage.format,
      this.translation.currentLanguage.code
    );
  }
}