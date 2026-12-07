import { Stock } from '@/models/stock';
import { getPrixVenteMin, getRemiseMax } from '@/shared/classes/generic-methods';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function DetLivraisonValidator(config: { getStock: () => Stock; getIsAdmin?: () => boolean }): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
        const stock = config.getStock();
        const isAdmin = config.getIsAdmin?.() ?? false;
        let errors: any = {};
        let hasError = false;

        const addError = (key: string) => {
            hasError = true;
            errors[key] = true;
        };

        let prixVente = control.get('prixVente');
        let remiseLivraison = control.get('remiseLivraison');
        let qteLivrer = control.get('qteLivrer');
        
        const prixVenteMin: number = getPrixVenteMin(stock);
        const remiseMax: number = getRemiseMax(stock);

        // Effective price: the remise is applied to the unit price. Clamp it to 0..100
        // here so the rule stays meaningful even if the input guard is bypassed.
        const remise = Math.min(100, Math.max(0, Number(remiseLivraison?.value ?? 0)));
        const prixEffectif = Number(prixVente?.value ?? 0) * (1 - remise / 100);
        if (!isAdmin && Number(qteLivrer?.value) > 0 && prixEffectif + 0.005 < prixVenteMin) {
            addError("prixVenteMustBeAtLeastEqualPrixVenteMin");
        }

        if(qteLivrer?.value === null || qteLivrer?.value === 0) {
            addError("qteLivrerMustBeDifferentFromZero");
        }

        if(!isAdmin && remiseLivraison?.value !== 100 && remiseLivraison?.value > remiseMax) {
            addError("remiseLivraisonMustBeAtMostEqualRemiseMax");
        }

        return hasError ? errors : null;
    }
}

