import { AbstractControl, FormArray, FormGroup, ValidationErrors } from '@angular/forms';
import { TypeEmploye } from '../enums/type-employe';
import { Livraison } from '@/models/livraison';
import { initObjectStock, Stock } from '@/models/stock';
import { Fournisseur, initObjectFournisseur } from '@/models/fournisseur';
import { initObjectPersonnel, Personnel } from '@/models/personnel';
import { initObjectRepertoire, Repertoire } from '@/models/repertoire';
import { TypeSearch } from '../enums/type-search';
import { OperationType } from '../enums/operation-type';
import { Facture } from '@/models/facture';
import { HttpHeaders } from '@angular/common/http';
import { Permission } from './other/permissions';
import { Role } from './role';

export interface AllValidationErrors {
    control_name: string;
    error_name: string;
    error_value: any;
    control_modified: string;
}

export function getHeadersPDF(): HttpHeaders {
    let headers = new HttpHeaders();
    headers = headers.set('Accept', 'application/pdf');
    return headers;
}

export function getHeadersSQL(): HttpHeaders {
    let headers = new HttpHeaders();
    headers = headers.set('Accept', 'application/sql');
    return headers;
}

export interface FormGroupControls {
    [key: string]: AbstractControl;
}

export function extractDecimalValue(input: string): number {
    if (!input) {
        return 0;
    }

    // Replace comma with dot
    let normalized = input.replace(",", ".");

    // Keep only digits and dots
    normalized = normalized.replace(/[^0-9.]/g, "");

    // Keep only the first decimal separator
    const firstDot = normalized.indexOf(".");

    if (firstDot !== -1) {
        normalized =
            normalized.substring(0, firstDot + 1) +
            normalized.substring(firstDot + 1).replace(/\./g, "");
    }

    return parseFloat(normalized) || 0;
}

export function getFormValidationErrors(controls: FormGroupControls): AllValidationErrors[] {
    let errors: AllValidationErrors[] = [];

    Object.keys(controls).forEach((key) => {
        const control = controls[key];

        if (control instanceof FormGroup) {
            errors = errors.concat(getFormValidationErrors(control.controls));
            control.markAsTouched({
                onlySelf: true
            });
        } else if (control instanceof FormArray) {
            control.controls.forEach((arrayControl, i) => {
                if (arrayControl instanceof FormGroup) {
                    errors = errors.concat(getFormValidationErrors(arrayControl.controls));
                } else {
                    const obj: FormGroupControls = {
                        [`${key}-${i}`]: arrayControl
                    };
                    errors = errors.concat(getFormValidationErrors(obj));
                }
            });
        }

        const controlErrors: ValidationErrors | null = control.errors;
        if (controlErrors !== null) {
            Object.keys(controlErrors).forEach((keyError) => {
                errors.push({
                    control_name: key,
                    error_name: keyError,
                    control_modified: beautifyControl(key),
                    error_value: controlErrors[keyError]
                });
            });
        }
    });

    return errors;
}

// Add the beautifyControl function if you don't have it
function beautifyControl(controlName: string): string {
    return controlName.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

// Define Message interface locally if not exported by primeng/api
export interface Message {
    severity?: string;
    summary?: string;
    detail?: string;
}

export function omit(obj: any, ...propsToOmit: any[]): any {
    const newObj = { ...obj }; // Create a shallow copy of the original object

    for (const prop of propsToOmit) {
        delete newObj[prop]; // Delete each specified property from the copy
    }

    return newObj; // Return the new object without the omitted properties
}

export function getLastDayOfMonth(dateDebut: Date): Date {
    return new Date(dateDebut.getFullYear(), dateDebut.getMonth() + 1, 0);
}

export function compareYearAndMonth(formDate: Date, backendDate: Date): boolean {
    if (!formDate || !backendDate) return false;

    const d1 = new Date(formDate);
    const d2 = new Date(backendDate);

    return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth(); // 0-based (0 = January)
}

export function mapTypePersonnel(value: number): string {
    const mapping: { [key: number]: string } = {
        0: 'NONE',
        1: 'ADMINISTRATEUR',
        2: 'GERANT',
        3: 'COMPATBLE',
        4: 'MAGASINIER',
        5: 'COMMERCIAL_INTERNE',
        6: 'COMMERCIAL_EXTERNE'
    };
    return mapping[value as keyof typeof mapping] ?? 'NONE';
}

export function mapTypeRepertoire(value: number): string {
    const mapping: { [key: number]: string } = {
        0: 'NONE',
        1: 'EMPLOYE',
        2: 'PHARMACIE',
        3: 'FOURNISSEUR',
        4: 'REVENDEUR'
    };
    return mapping[value as keyof typeof mapping] ?? 'NONE';
}

export function arrayToMap<T>(array: T[], keyAttr: keyof T, valueAttrs: (keyof T)[], separators: string[]): Map<number, string> {
    const result = new Map<number, string>();

    if (array && array.length > 0) {
        array.forEach((item) => {
            try {
                const key = Number(item[keyAttr]);

                // Concatenate values from the specified attributes with corresponding separators
                const value = valueAttrs
                    .map((attr, index) => {
                        const attrValue = item[attr];
                        return attrValue !== undefined && attrValue !== null ? String(attrValue) : '';
                    })
                    .reduce((acc, curr, index) => {
                        const separator = separators[index] || ''; // Use the separator if provided, or empty string
                        const returnedValue: string = index === 0 ? curr + separator : acc + (acc && curr ? separator : '') + curr;
                        return returnedValue;
                    }, '');

                result.set(key, value);
            } catch (error) {
                throw new Error('Failed to convert key attribute to BigInt: ' + error);
            }
        });
    }

    return result;
}

export function getElementFromMap(map: Map<number, string>, key: number): string {
    const keyNumber = typeof key === 'string' ? Number(key) : key;
    const value = map.get(keyNumber);
    return value !== undefined ? value : '';
}

export function getElementFromMap1(map: Map<number, string>, id: number) {
    const value = map.get(id) || '';
    return value;
}

export function mapToDateBackEnd(dateToMap: Date): Date {
    const formattedDate = dateToMap.toLocaleDateString().split('/');
    return new Date(formattedDate[2] + '-' + formattedDate[1] + '-' + formattedDate[0]);
}

export function toLocalDate(date: Date): string {
    return date.toISOString().substring(0, 10);
}

/**
 * Date-only value at UTC midnight, so the backend's LocalDate receives the same day
 * regardless of the browser timezone (a local-midnight Date would shift in UTC+1).
 */
export function dateOnlyUtc(date: Date | null | undefined): Date | null {
    if (!date) {
        return null;
    }
    return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

export function convertToDateOnly(date: Date): Date {
    const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    return dateOnly;
}

export function mapToDateTimeBackEnd(dateToMap: Date | string): Date {
    if (typeof dateToMap === 'string') {
        dateToMap = new Date(dateToMap);
    }
    // Extract individual components of the Date object
    const year = dateToMap.getFullYear();
    const month = String(dateToMap.getMonth() + 1).padStart(2, '0'); // Months are zero-based
    const day = String(dateToMap.getDate()).padStart(2, '0');
    const hours = String(dateToMap.getHours()).padStart(2, '0');
    const minutes = String(dateToMap.getMinutes()).padStart(2, '0');
    const seconds = String(dateToMap.getSeconds()).padStart(2, '0');

    // Construct the LocalDateTime string in the format: 'YYYY-MM-DDTHH:mm:ss'
    let date: Date = new Date(`${year}-${month}-${day}T${hours}:${minutes}:${seconds}`);

    const timezoneOffset = -dateToMap.getTimezoneOffset();
    const adjustedDate = new Date(date.getTime() + timezoneOffset * 60 * 1000);

    return adjustedDate;
}

export function getDRPP(id: number, mapOfDRPPOfEmployees: Map<number, string>): string {
    return getElementFromMap(mapOfDRPPOfEmployees, id);
}

export function getAttribut(id: number, map: Map<number, string>): string {
    return getElementFromMap(map, id);
}

export function messageSucces(): Message {
    return { severity: 'success', summary: 'Succès', detail: 'Opération effectuée avec succès.' };
}

export function messageErreur(): Message {
    return { severity: 'error', summary: 'Erreur', detail: "Une erreur est survenue lors de l'opération. Veuillez réessayer l'opération" };
}

export function messageModification(): Message {
    return { severity: 'info', summary: 'Modification', detail: 'Modification effectuée avec succès.' };
}

export function messageSuppression(): Message {
    return { severity: 'warn', summary: 'Suppression', detail: 'Suppression effectuée avec succès.' };
}

export function convertTypeEmploye(typeEmploye: TypeEmploye): TypeEmploye {
    let typeEmployeReturn: TypeEmploye = TypeEmploye.ADMIN;
    if (typeEmploye.toLocaleString() === 'ADMIN') {
        typeEmployeReturn = TypeEmploye.ADMIN;
    } else if (typeEmploye.toLocaleString() === 'NORMAL') {
        typeEmployeReturn = TypeEmploye.NORMAL;
    } else if (typeEmploye.toLocaleString() === 'ADMIN_A') {
        typeEmployeReturn = TypeEmploye.ADMIN_A;
    } else if (typeEmploye.toLocaleString() === 'ADMIN_B') {
        typeEmployeReturn = TypeEmploye.ADMIN_B;
    } else if (typeEmploye.toLocaleString() === 'SOFT') {
        typeEmployeReturn = TypeEmploye.SOFT;
    }

    return typeEmployeReturn;
}

export function returnValueOfNumberControl(control: AbstractControl, libel: string): number | null {
    return control.get(libel) !== null && control.get(libel)?.value !== null && control.get(libel)?.value !== 0 && control.get(libel)?.value !== '0' ? control.get(libel)?.value : null;
}

export function returnValueOfNumberProperty(value: number | null | string): number | null {
    return value !== null && value !== null && value !== 0 && value !== '0' ? Number(value) : null;
}

export function getTypeOperation(operationType: OperationType): number {
    return operationType === OperationType.ADD ? 1 : operationType === OperationType.DELETE ? 2 : 3;
}

export function ajusterMontants1(livraison: Livraison, sommeTotale: number): Livraison {
    if (livraison.dateReglement == null) livraison.mntReglement = 0.0;
    if (livraison.dateReglement2 == null) livraison.mntReglement2 = 0.0;
    if (livraison.dateReglement3 == null) livraison.mntReglement3 = 0.0;
    if (livraison.dateReglement4 == null) livraison.mntReglement4 = 0.0;

    let nombreReglements = 1; // mntReglement toujours présent
    if (livraison.dateReglement2 != null) nombreReglements++;
    if (livraison.dateReglement3 != null) nombreReglements++;
    if (livraison.dateReglement4 != null) nombreReglements++;

    // Diviser la somme totale par le nombre de règlements disponibles
    let montantParReglement = nombreReglements > 0 ? sommeTotale / nombreReglements : sommeTotale;

    if (livraison.dateReglement != null && livraison.mntReglement == 0.0 && sommeTotale > 0) livraison.mntReglement = montantParReglement > 1 ? 1 : montantParReglement;
    if (livraison.dateReglement2 != null && livraison.mntReglement2 == 0.0 && sommeTotale > 0) livraison.mntReglement2 = montantParReglement > 1 ? 1 : montantParReglement;
    if (livraison.dateReglement3 != null && livraison.mntReglement3 == 0.0 && sommeTotale > 0) livraison.mntReglement3 = montantParReglement > 1 ? 1 : montantParReglement;
    if (livraison.dateReglement4 != null && livraison.mntReglement4 == 0.0 && sommeTotale > 0) livraison.mntReglement4 = montantParReglement > 1 ? 1 : montantParReglement;

    let trvErreur: boolean = true;

    while (trvErreur) {
        // Calculer la somme actuelle des règlements
        let sommeActuelle = livraison.mntReglement + livraison.mntReglement2 + livraison.mntReglement3 + livraison.mntReglement4;

        // Calculer la différence à ajuster
        let difference = sommeTotale - sommeActuelle;

        let reste: number = 0;
        // Ajuster le dernier montant disponible
        if (livraison.dateReglement4 != null) {
            livraison.mntReglement4 = livraison.mntReglement4 + difference;

            if (livraison.mntReglement4 < 0) {
                reste = Math.abs(livraison.mntReglement4) + 1;
                if (sommeTotale > 0) {
                    livraison.mntReglement4 = 1;
                } else {
                    livraison.mntReglement4 = 0;
                }
            }

            if (livraison.dateReglement3 != null) {
                livraison.mntReglement3 = livraison.mntReglement3 - reste;

                if (livraison.mntReglement3 < 0) {
                    reste = Math.abs(livraison.mntReglement3) + 1;

                    if (sommeTotale > 0) {
                        livraison.mntReglement3 = 1;
                    } else {
                        livraison.mntReglement3 = 0;
                    }
                }

                if (livraison.dateReglement2 != null) {
                    livraison.mntReglement2 = livraison.mntReglement2 - reste;

                    if (livraison.mntReglement2 < 0) {
                        reste = Math.abs(livraison.mntReglement2) + 1;

                        if (sommeTotale > 0) {
                            livraison.mntReglement2 = 1;
                        } else {
                            livraison.mntReglement2 = 0;
                        }

                        livraison.mntReglement = livraison.mntReglement - reste;
                    }
                } else {
                    livraison.mntReglement = livraison.mntReglement - reste;
                }
            } else if (livraison.dateReglement2 != null) {
                livraison.mntReglement2 = livraison.mntReglement2 - reste;

                if (livraison.mntReglement2 < 0) {
                    reste = Math.abs(livraison.mntReglement2) + 1;

                    if (sommeTotale > 0) {
                        livraison.mntReglement2 = 1;
                    } else {
                        livraison.mntReglement2 = 0;
                    }

                    livraison.mntReglement = livraison.mntReglement - reste;
                }
            } else if (livraison.dateReglement3 != null) {
                livraison.mntReglement3 = livraison.mntReglement3 + difference;

                if (livraison.mntReglement3 < 0) {
                    reste = Math.abs(livraison.mntReglement3) + 1;
                    if (sommeTotale > 0) {
                        livraison.mntReglement3 = 1;
                    } else {
                        livraison.mntReglement3 = 0;
                    }
                }

                if (livraison.dateReglement2 != null) {
                    livraison.mntReglement2 = livraison.mntReglement2 - reste;

                    if (livraison.mntReglement2 < 0) {
                        reste = Math.abs(livraison.mntReglement2) + 1;
                        if (sommeTotale > 0) {
                            livraison.mntReglement2 = 1;
                        } else {
                            livraison.mntReglement2 = 0;
                        }

                        livraison.mntReglement = livraison.mntReglement - reste;
                    }
                } else if (livraison.dateReglement2 != null) {
                    livraison.mntReglement2 = livraison.mntReglement2 + difference;

                    if (livraison.mntReglement2 < 0) {
                        reste = Math.abs(livraison.mntReglement2) + 1;

                        if (sommeTotale > 0) {
                            livraison.mntReglement2 = 1;
                        } else {
                            livraison.mntReglement2 = 0;
                        }

                        livraison.mntReglement = livraison.mntReglement - reste;
                    }
                } else {
                    livraison.mntReglement = livraison.mntReglement + difference;
                }

                sommeActuelle = livraison.mntReglement + livraison.mntReglement2 + livraison.mntReglement3 + livraison.mntReglement4;

                if (sommeActuelle == sommeTotale) {
                    trvErreur = false;
                }
            }
        }
    }

    return livraison;
}

export function getPrixVenteMin(stock: Stock): number {
    return stock.prixVentMin4 > 0 ? stock.prixVentMin4 : stock.prixVentMin3 > 0 ? stock.prixVentMin3 : stock.prixVentMin2 > 0 ? stock.prixVentMin2 : stock.prixVentMin1 > 0 ? stock.prixVentMin1 : stock.pvttc;
}

export function getRemiseMax(stock: Stock): number {
    return stock.remiseMax4 > 0 ? stock.remiseMax4 : stock.remiseMax3 > 0 ? stock.remiseMax3 : stock.remiseMax2 > 0 ? stock.remiseMax2 : stock.remiseMax1;
}

/** Drops the decimal part of a BL/BF total (665.56 -> 665), no rounding. */
export function truncateMontant(value: number | null | undefined): number {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return 0;
    }
    return Math.trunc(Number(value));
}

/** Etablissement percentages: null / non-finite -> 0, clamped to 0..100, 2 decimals. */
export function normaliserPourcentage(value: number | null | undefined): number {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
        return 0;
    }
    const bornee = Math.min(100, Math.max(0, Number(value)));
    return Math.round(bornee * 100) / 100;
}

/**
 * Benefit of one delivery/invoice line:
 * montantProduit - (qte * pattc) - (qte * pattc * pourcentage / 100).
 * The caller chooses the percentage (pourcentageLiv or pourcentageLivExterne).
 */
export function calculerBeneficeLigne(
    montantProduit: number | null | undefined,
    qte: number | null | undefined,
    pattc: number | null | undefined,
    pourcentage: number | null | undefined
): number {
    const montant = Number.isFinite(Number(montantProduit)) ? Number(montantProduit) : 0;
    const quantite = Number.isFinite(Number(qte)) ? Number(qte) : 0;
    const cout = Number.isFinite(Number(pattc)) ? Number(pattc) : 0;
    const pct = Number.isFinite(Number(pourcentage)) ? Number(pourcentage) : 0;
    return montant - quantite * cout - (quantite * cout * pct) / 100;
}

/** Mirrors the main stock screen: no positive min price / pvttc means no remise allowance. */
export function calculerRemiseMax1(pvttc: number | null | undefined, prixVentMin1: number | null | undefined): number {
    if (!pvttc || pvttc <= 0 || !prixVentMin1 || prixVentMin1 <= 0) {
        return 0;
    }
    return Math.max(0, (pvttc - prixVentMin1) / (pvttc * 0.01));
}

/** Parses a typed remise ("45,5" -> 45.5); an empty or non-finite value stays null. */
export function parseRemiseTexte(text: string | null | undefined): number | null {
    if (text === null || text === undefined) {
        return null;
    }
    const trimmed = String(text).trim().replace(',', '.');
    if (trimmed === '') {
        return null;
    }
    const value = Number(trimmed);
    return Number.isFinite(value) ? value : null;
}

/** True when a defined remise falls outside the allowed 0..100 range. */
export function estRemiseHorsPlage(value: number | null | undefined): boolean {
    return value !== null && value !== undefined && (Number(value) < 0 || Number(value) > 100);
}

export function mapNumChequeFields(formGroup: FormGroup, livraison: Livraison): Livraison {
    livraison.numCheque = formGroup.get('numCheque')?.value;
    livraison.numCheque2 = formGroup.get('numCheque2')?.value;
    livraison.numCheque3 = formGroup.get('numCheque3')?.value;
    livraison.numCheque4 = formGroup.get('numCheque4')?.value;
    return livraison;
}

export function findInvalidControls(formGroup: FormGroup): string[] {
    const invalid = [];
    const controls = formGroup.controls;
    for (const name in controls) {
        if (controls[name].invalid) {
            invalid.push(name);
        }
    }
    return invalid;
}

export function getAllInvalidFields(form: FormGroup | FormArray): { [key: string]: AbstractControl } {
    const invalidFields: { [key: string]: AbstractControl } = {}; // Key: path, Value: control

    const recurse = (c: AbstractControl, path: string = '') => {
        if (c.invalid && (c.dirty || c.touched)) {
            // Optional: Only if touched/dirty
            invalidFields[path] = c;
        }

        if (c instanceof FormGroup || c instanceof FormArray) {
            Object.keys(c.controls).forEach((key) => {
                recurse(c.get(key)!, path ? `${path}.${key}` : key);
            });
        }
    };

    recurse(form);
    return invalidFields;
}

export function ajusterMontants(livraison: Livraison, sommeTotale: number): Livraison {
    // Array of payment fields for easier iteration
    const paymentFields = [
        { date: 'dateReglement', amount: 'mntReglement' },
        { date: 'dateReglement2', amount: 'mntReglement2' },
        { date: 'dateReglement3', amount: 'mntReglement3' },
        { date: 'dateReglement4', amount: 'mntReglement4' }
    ] as const;

    // Reset amounts for payments without dates
    paymentFields.forEach((field) => {
        if (livraison[field.date] == null) {
            livraison[field.amount] = 0.0;
        }
    });

    if (sommeTotale == 0) {
        paymentFields.forEach((field) => {
            livraison[field.amount] = 0.0;
        });
        return livraison;
    }

    // Get active payments (those with dates)
    const activePayments = paymentFields.filter((field) => livraison[field.date] != null);

    if (activePayments.length === 0) return livraison;

    // Initialize zero amounts with equal distribution
    const amountPerPayment = sommeTotale / activePayments.length;
    const minAmount = sommeTotale > 0 ? 1 : 0;

    activePayments.forEach((field) => {
        if (livraison[field.amount] === 0.0 && sommeTotale > 0) {
            livraison[field.amount] = Math.min(amountPerPayment, 1);
        }
    });

    // Adjust to match total exactly
    const currentSum: number = activePayments.reduce((sum: number, field) => sum + Number(livraison[field.amount]), 0);
    const difference: number = sommeTotale - currentSum;

    // Apply difference to the first active payment
    const firstPayment = activePayments[0];
    livraison[firstPayment.amount] = Number(livraison[firstPayment.amount]) + difference;

    // Ensure no negative amounts by redistributing
    for (let i = 1; i < activePayments.length; i++) {
        const field = activePayments[i];

        if (livraison[field.amount] < 0) {
            const deficit: number = Math.abs(livraison[field.amount]);
            livraison[field.amount] = minAmount;
            // Transfer deficit to next payment
            if (i < activePayments.length - 1) {
                livraison[activePayments[i + 1].amount] = Number(livraison[activePayments[i + 1].amount]) - (deficit + (minAmount > 0 ? 1 : 0));
            }
        }
    }

    return livraison;
}

export function ajusterMontantsFacture(facture: Facture, sommeTotale: number): Facture {
    // Array of payment fields for easier iteration
    const paymentFields = [
        { date: 'dateReglement', amount: 'mntReglement' },
        { date: 'dateReglement2', amount: 'mntReglement2' },
        { date: 'dateReglement3', amount: 'mntReglement3' },
        { date: 'dateReglement4', amount: 'mntReglement4' }
    ] as const;

    // Reset amounts for payments without dates
    paymentFields.forEach((field) => {
        if (facture[field.date] == null) {
            facture[field.amount] = 0.0;
        }
    });

    if (sommeTotale == 0) {
        paymentFields.forEach((field) => {
            facture[field.amount] = 0.0;
        });
        return facture;
    }

    // Get active payments (those with dates)
    const activePayments = paymentFields.filter((field) => facture[field.date] != null);

    if (activePayments.length === 0) return facture;

    // Initialize zero amounts with equal distribution
    const amountPerPayment = sommeTotale / activePayments.length;
    const minAmount = sommeTotale > 0 ? 1 : 0;

    activePayments.forEach((field) => {
        if (facture[field.amount] === 0.0 && sommeTotale > 0) {
            facture[field.amount] = Math.min(amountPerPayment, 1);
        }
    });

    // Adjust to match total exactly
    const currentSum: number = activePayments.reduce((sum: number, field) => sum + Number(facture[field.amount]), 0);
    const difference: number = sommeTotale - currentSum;

    // Apply difference to the first active payment
    const firstPayment = activePayments[0];
    facture[firstPayment.amount] = Number(facture[firstPayment.amount]) + difference;

    // Ensure no negative amounts by redistributing
    for (let i = 1; i < activePayments.length; i++) {
        const field = activePayments[i];

        if (facture[field.amount] < 0) {
            const deficit: number = Math.abs(facture[field.amount]);
            facture[field.amount] = minAmount;
            // Transfer deficit to next payment
            if (i < activePayments.length - 1) {
                facture[activePayments[i + 1].amount] = Number(facture[activePayments[i + 1].amount]) - (deficit + (minAmount > 0 ? 1 : 0));
            }
        }
    }

    return facture;
}

// Overload signatures: TypeScript uses these for inference, not the implementation
export function initObjectSearch(archiver: boolean, supprimer: boolean, type: TypeSearch.Fournisseur): Fournisseur;
export function initObjectSearch(archiver: boolean, supprimer: boolean, type: TypeSearch.Stock): Stock;
export function initObjectSearch(archiver: boolean, supprimer: boolean, type: TypeSearch.Personnel): Personnel;
export function initObjectSearch(archiver: boolean, supprimer: boolean, type: TypeSearch.Repertoire): Repertoire;
export function initObjectSearch(archiver: boolean, supprimer: boolean, type: TypeSearch): Fournisseur | Stock | Personnel | Repertoire | null;

// Single implementation (must match the last overload's signature)
export function initObjectSearch(archiver: boolean, supprimer: boolean, type: TypeSearch): Fournisseur | Stock | Personnel | Repertoire | null {
    if (type == TypeSearch.Fournisseur) {
        let objectSearch: Fournisseur = initObjectFournisseur();
        objectSearch.archiver = archiver;
        objectSearch.supprimer = supprimer;
        return objectSearch;
    } else if (type == TypeSearch.Stock) {
        let objectSearch: Stock = initObjectStock();
        objectSearch.archiver = archiver;
        objectSearch.supprimer = supprimer;
        return objectSearch;
    } else if (type == TypeSearch.Personnel) {
        let objectSearch: Personnel = initObjectPersonnel();
        objectSearch.archiver = archiver;
        objectSearch.supprimer = supprimer;
        return objectSearch;
    } else if (type == TypeSearch.Repertoire) {
        let objectSearch: Repertoire = initObjectRepertoire();
        objectSearch.archiver = archiver;
        objectSearch.bloquer = supprimer; // Note: This differs from other branches—consider consistency if 'supprimer' means the same
        return objectSearch;
    } else {
        return null;
    }
}

export function hasPermission(permissions: string[], listPermissions: string[]): boolean {
    return listPermissions.some((permission) => permissions.includes(permission)) || permissions.includes(Permission.ALL);
}

function toValidDate(value: Date | string | null | undefined): Date | null {
    if (value == null) {
        return null;
    }
    const date = value instanceof Date ? value : new Date(value);
    return isNaN(date.getTime()) ? null : date;
}

export function areInTheSameDay(role: Role, date: Date | string | null | undefined, dateToCompare: Date | string | null | undefined, includeGerant: boolean): boolean {
    if (role.isAdmin || (includeGerant && role.isGerant)) {
        return true;
    }

    const day = toValidDate(date);
    const reference = toValidDate(dateToCompare);
    if (day == null || reference == null) {
        return false;
    }
    return day.getFullYear() === reference.getFullYear() && day.getMonth() === reference.getMonth() && day.getDate() === reference.getDate();
}
