import { FormControl, FormGroup } from '@angular/forms';

import { StockQuickValidator } from '@/validators/stock-quick-validator';

function initFormGroup(pattc: number | null, pvttc: number | null, prixVentMin1: number | null = null): FormGroup {
    return new FormGroup(
        { pattc: new FormControl(pattc), pvttc: new FormControl(pvttc), prixVentMin1: new FormControl(prixVentMin1) },
        { validators: StockQuickValidator }
    );
}

describe('StockQuickValidator', () => {
    it('accepts a pattc lower than pvttc', () => {
        const formGroup = initFormGroup(10, 20);

        expect(formGroup.errors).toBeNull();
    });

    it('rejects a pattc equal to pvttc', () => {
        const formGroup = initFormGroup(20, 20);

        expect(formGroup.errors).toEqual({ pvttcMustBeGreatThanPattc: true });
    });

    it('rejects a pattc greater than pvttc', () => {
        const formGroup = initFormGroup(30, 20);

        expect(formGroup.errors).toEqual({ pvttcMustBeGreatThanPattc: true });
    });

    it('does not add a group error when values are null', () => {
        expect(initFormGroup(null, 20).errors).toBeNull();
        expect(initFormGroup(10, null).errors).toBeNull();
        expect(initFormGroup(null, null).errors).toBeNull();
    });

    it('does not add a group error when values are zero', () => {
        expect(initFormGroup(0, 20).errors).toBeNull();
        expect(initFormGroup(10, 0).errors).toBeNull();
        expect(initFormGroup(0, 0).errors).toBeNull();
    });

    it('accepts a prixVentMin1 between pattc and pvttc', () => {
        expect(initFormGroup(10, 20, 15).errors).toBeNull();
    });

    it('rejects a prixVentMin1 below pattc', () => {
        expect(initFormGroup(10, 20, 8).errors).toEqual({ prixVentMin1MustBeGreaterThanPATTC: true });
    });

    it('rejects a prixVentMin1 above pvttc', () => {
        expect(initFormGroup(10, 20, 25).errors).toEqual({ prixVentMin1MustBeLessThanPvttc: true });
    });

    it('accumulates several errors in one validation run', () => {
        expect(initFormGroup(20, 20, 21).errors).toEqual({
            pvttcMustBeGreatThanPattc: true,
            prixVentMin1MustBeLessThanPvttc: true
        });
    });

    it('ignores a null or zero prixVentMin1', () => {
        expect(initFormGroup(10, 20, 0).errors).toBeNull();
        expect(initFormGroup(10, 20, null).errors).toBeNull();
    });
});
