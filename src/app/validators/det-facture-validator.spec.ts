import { FormControl, FormGroup } from '@angular/forms';

import { initObjectStock, Stock } from '@/models/stock';
import { DetFactureValidator } from '@/validators/det-facture-validator';

function stockTest2(): Stock {
    return {
        ...initObjectStock(),
        id: BigInt(2),
        designation: 'Test2',
        pvttc: 60,
        remiseMax1: 33.333333333333336,
        remiseMax2: 16.666666666666668,
        remiseMax3: 0,
        remiseMax4: 0,
        prixVentMin1: 80,
        prixVentMin2: 70,
        prixVentMin3: 0,
        prixVentMin4: 0
    };
}

function initFormGroup(holder: { stock: Stock; isAdmin?: boolean }, remise: number | null, prixVente = 60): FormGroup {
    return new FormGroup(
        {
            prixVente: new FormControl(prixVente),
            remiseFacture: new FormControl(remise),
            qteFacturer: new FormControl(1)
        },
        { validators: DetFactureValidator({ getStock: () => holder.stock, getIsAdmin: () => holder.isAdmin ?? false }) }
    );
}

describe('DetFactureValidator', () => {
    it('accepts a remise below the stock remise max', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 10);

        expect(formGroup.valid).toBeTrue();
        expect(formGroup.errors).toBeNull();
    });

    it('rejects a remise above the stock remise max', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 20);

        expect(formGroup.valid).toBeFalse();
        expect(formGroup.errors).toEqual({ remiseFactureMustBeAtMostEqualRemiseMax: true });
    });

    it('accepts a remise above the stock remise max for an admin', () => {
        const formGroup = initFormGroup({ stock: stockTest2(), isAdmin: true }, 20);

        expect(formGroup.errors?.['remiseFactureMustBeAtMostEqualRemiseMax']).toBeUndefined();
    });

    it('does not check the price when prixVente equals the stock pvttc', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 20, 60);

        expect(formGroup.valid).toBeFalse();
        expect(formGroup.errors).toEqual({ remiseFactureMustBeAtMostEqualRemiseMax: true });
        expect(formGroup.errors?.['prixVenteMustBeAtLeastEqualPrixVenteMin']).toBeUndefined();
    });

    it('checks the price once prixVente differs from the stock pvttc', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 10, 55);

        expect(formGroup.valid).toBeFalse();
        expect(formGroup.errors).toEqual({ prixVenteMustBeAtLeastEqualPrixVenteMin: true });
        expect(formGroup.errors?.['remiseFactureMustBeAtMostEqualRemiseMax']).toBeUndefined();
    });

    it('skips the price minimum for an admin', () => {
        const formGroup = initFormGroup({ stock: stockTest2(), isAdmin: true }, 10, 55);

        expect(formGroup.valid).toBeTrue();
        expect(formGroup.errors?.['prixVenteMustBeAtLeastEqualPrixVenteMin']).toBeUndefined();
    });

    it('reads the stock on every validation run instead of capturing it', () => {
        const holder = { stock: initObjectStock() };
        const formGroup = initFormGroup(holder, 10);

        expect(formGroup.valid).toBeFalse();
        expect(formGroup.errors).toEqual({ remiseFactureMustBeAtMostEqualRemiseMax: true });

        holder.stock = stockTest2();
        formGroup.updateValueAndValidity();

        expect(formGroup.valid).toBeTrue();
        expect(formGroup.errors).toBeNull();
    });

    it('accepts a negative qteFacturer', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 10);
        formGroup.patchValue({ qteFacturer: -2 });

        expect(formGroup.errors?.['qteFacturerMustBeDifferentFromZero']).toBeUndefined();
    });

    it('rejects a zero qteFacturer', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 10);
        formGroup.patchValue({ qteFacturer: 0 });

        expect(formGroup.errors?.['qteFacturerMustBeDifferentFromZero']).toBeTrue();
    });
});
