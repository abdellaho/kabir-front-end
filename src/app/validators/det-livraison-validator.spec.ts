import { FormControl, FormGroup } from '@angular/forms';

import { initObjectStock, Stock } from '@/models/stock';
import { DetLivraisonValidator } from '@/validators/det-livraison-validator';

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
            remiseLivraison: new FormControl(remise),
            qteLivrer: new FormControl(1)
        },
        { validators: DetLivraisonValidator({ getStock: () => holder.stock, getIsAdmin: () => holder.isAdmin ?? false }) }
    );
}

describe('DetLivraisonValidator', () => {
    it('accepts a remise below the stock remise max when the effective price reaches the minimum', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 10, 100);

        expect(formGroup.valid).toBeTrue();
        expect(formGroup.errors).toBeNull();
    });

    it('rejects a remise above the stock remise max', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 20, 200);

        expect(formGroup.valid).toBeFalse();
        expect(formGroup.errors).toEqual({ remiseLivraisonMustBeAtMostEqualRemiseMax: true });
    });

    it('accepts a remise above the stock remise max for an admin', () => {
        const formGroup = initFormGroup({ stock: stockTest2(), isAdmin: true }, 20);

        expect(formGroup.errors?.['remiseLivraisonMustBeAtMostEqualRemiseMax']).toBeUndefined();
    });

    it('rejects a remise of 100 when the minimum is above 0', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 100, 100);

        expect(formGroup.valid).toBeFalse();
        expect(formGroup.errors).toEqual({ prixVenteMustBeAtLeastEqualPrixVenteMin: true });
        expect(formGroup.errors?.['remiseLivraisonMustBeAtMostEqualRemiseMax']).toBeUndefined();
    });

    it('reads the stock on every validation run instead of capturing it', () => {
        const holder = { stock: initObjectStock() };
        const formGroup = initFormGroup(holder, 10, 100);

        expect(formGroup.valid).toBeFalse();
        expect(formGroup.errors).toEqual({ remiseLivraisonMustBeAtMostEqualRemiseMax: true });

        holder.stock = stockTest2();
        formGroup.updateValueAndValidity();

        expect(formGroup.valid).toBeTrue();
        expect(formGroup.errors).toBeNull();
    });

    it('rejects the default pvttc price when the eligible minimum is higher', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 10, 60);

        expect(formGroup.valid).toBeFalse();
        expect(formGroup.errors).toEqual({ prixVenteMustBeAtLeastEqualPrixVenteMin: true });
        expect(formGroup.errors?.['remiseLivraisonMustBeAtMostEqualRemiseMax']).toBeUndefined();
    });

    it('rejects a price driven below the minimum by the remise', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 16, 80);

        expect(formGroup.valid).toBeFalse();
        expect(formGroup.errors).toEqual({ prixVenteMustBeAtLeastEqualPrixVenteMin: true });
        expect(formGroup.errors?.['remiseLivraisonMustBeAtMostEqualRemiseMax']).toBeUndefined();
    });

    it('accepts a price above the minimum with a remise', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 10, 100);

        expect(formGroup.valid).toBeTrue();
        expect(formGroup.errors).toBeNull();
    });

    it('rejects a price below the minimum', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 10, 55);

        expect(formGroup.valid).toBeFalse();
        expect(formGroup.errors).toEqual({ prixVenteMustBeAtLeastEqualPrixVenteMin: true });
        expect(formGroup.errors?.['remiseLivraisonMustBeAtMostEqualRemiseMax']).toBeUndefined();
    });

    it('only reports the qte error when qteLivrer is zero', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 10, 60);
        formGroup.patchValue({ qteLivrer: 0 });

        expect(formGroup.errors).toEqual({ qteLivrerMustBeDifferentFromZero: true });
        expect(formGroup.errors?.['prixVenteMustBeAtLeastEqualPrixVenteMin']).toBeUndefined();
    });

    it('skips the price minimum for an admin', () => {
        const formGroup = initFormGroup({ stock: stockTest2(), isAdmin: true }, 10, 55);

        expect(formGroup.valid).toBeTrue();
        expect(formGroup.errors?.['prixVenteMustBeAtLeastEqualPrixVenteMin']).toBeUndefined();
    });

    it('accepts a negative qteLivrer', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 10);
        formGroup.patchValue({ qteLivrer: -2 });

        expect(formGroup.errors?.['qteLivrerMustBeDifferentFromZero']).toBeUndefined();
        expect(formGroup.errors?.['prixVenteMustBeAtLeastEqualPrixVenteMin']).toBeUndefined();
    });

    it('rejects a zero qteLivrer', () => {
        const formGroup = initFormGroup({ stock: stockTest2() }, 10);
        formGroup.patchValue({ qteLivrer: 0 });

        expect(formGroup.errors?.['qteLivrerMustBeDifferentFromZero']).toBeTrue();
    });
});
