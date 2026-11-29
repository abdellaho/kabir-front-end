import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const StockQuickValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const pattc = control.get('pattc')?.value;
    const pvttc = control.get('pvttc')?.value;
    const prixVentMin1 = control.get('prixVentMin1')?.value;
    const errors: ValidationErrors = {};

    if (pattc !== null && pattc !== undefined && pattc !== 0 && pvttc !== null && pvttc !== undefined && pvttc !== 0 && pattc >= pvttc) {
        errors['pvttcMustBeGreatThanPattc'] = true;
    }

    // Same min-price bounds as the main stock screen, so a quick-created stock cannot
    // silently end up with a remiseMax1 of 0 because prixVentMin1 is out of range.
    if (prixVentMin1 > 0 && pattc > 0 && prixVentMin1 < pattc) {
        errors['prixVentMin1MustBeGreaterThanPATTC'] = true;
    }

    if (prixVentMin1 > 0 && pvttc > 0 && prixVentMin1 > pvttc) {
        errors['prixVentMin1MustBeLessThanPvttc'] = true;
    }

    return Object.keys(errors).length > 0 ? errors : null;
};
