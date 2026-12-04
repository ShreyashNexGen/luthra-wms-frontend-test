import { Directive, HostListener, ElementRef, Renderer2, forwardRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';

@Directive({
    selector: '[appTrimInput]',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => TrimInputDirective),
            multi: true
        }
    ]
})
export class TrimInputDirective {
  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private el: ElementRef, private renderer: Renderer2) {}

  @HostListener('blur') onBlur() {
    const input = this.el.nativeElement as HTMLInputElement;
    const trimmedValue = input.value.trim();
    this.renderer.setProperty(input, 'value', trimmedValue);
    this.onChange(trimmedValue); // Update form control value
  }

  @HostListener('input', ['$event.target.value'])
  onInput(value: string) {
    this.onChange(value.trim());
  }

  registerOnChange(fn: (value: any) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    // Optionally handle disabled state
  }

  writeValue(value: any): void {
    if (value !== undefined) {
      this.renderer.setProperty(this.el.nativeElement, 'value', value.trim());
    }
  }
}
