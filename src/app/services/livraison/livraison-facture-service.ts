import { Injectable } from '@angular/core';
import { MessageService } from 'primeng/api';
import { catchError, firstValueFrom, of } from 'rxjs';

import { DetFacture, initObjectDetFacture } from '@/models/det-facture';
import { DetLivraison } from '@/models/det-livraison';
import { Facture, initObjectFacture } from '@/models/facture';
import { Livraison } from '@/models/livraison';
import { Personnel } from '@/models/personnel';
import { Repertoire } from '@/models/repertoire';
import { Stock } from '@/models/stock';
import { FactureService } from '@/services/facture/facture-service';
import { APP_MESSAGES } from '@/shared/classes/app-messages';
import { FactureData, initFactureData } from '@/shared/classes/facture-data';
import { ajusterMontantsFacture, mapToDateTimeBackEnd, truncateMontant } from '@/shared/classes/generic-methods';

export interface FactureLists {
    listPersonnel: Personnel[];
    listRepertoire: Repertoire[];
    listStock: Stock[];
}

/**
 * Builds the payload of the facture dialog (app-facture-update-component) from a saved livraison.
 * Shared by the livraison list (row action) and the livraison update screen (Facturer button).
 */
@Injectable({ providedIn: 'root' })
export class LivraisonFactureService {
    private msg = APP_MESSAGES;

    constructor(
        private factureService: FactureService,
        private messageService: MessageService
    ) {}

    async buildFactureData(livraison: Livraison, listDetLivraison: DetLivraison[], lists: FactureLists): Promise<FactureData | null> {
        if (!livraison || !livraison.id) {
            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.components.livraison.errors.noLivraison });
            return null;
        }

        if (!listDetLivraison || listDetLivraison.length === 0) {
            this.messageService.add({ severity: 'error', summary: this.msg.summary.labelError, detail: this.msg.components.livraison.errors.noDetLivraison });
            return null;
        }

        try {
            const factureData: FactureData = initFactureData();
            const facture: Facture = this.livraisonToFacture(livraison, initObjectFacture());

            await this.generateNumFacture(facture);
            // Copied payments must be re-split to the truncated total.
            ajusterMontantsFacture(facture, facture.mantantBF);

            if (listDetLivraison.length === 1 && livraison.facturer100) {
                facture.facturer100 = true;
            }

            const listDetFacture: DetFacture[] = listDetLivraison.map((detLivraison: DetLivraison) => {
                const det: DetLivraison = this.enrichDetLivraison(detLivraison, lists.listStock);
                let mntProduit: number = det.montantProduit;

                if (facture.facturer100 && det.remiseLivraison === 100.0) {
                    mntProduit = det.qteLivrer * det.prixVente;
                }

                const detFacture: DetFacture = initObjectDetFacture();

                detFacture.stock = det.stock;
                detFacture.stockId = det.stockId;
                detFacture.stockDesignation = det.stockDesignation;
                detFacture.stockPvttc = det.stockPvttc;
                detFacture.stockQteFacturer = det.stockQteFacturer;
                detFacture.qteFacturer = det.qteLivrer;
                detFacture.prixVente = det.prixVente;
                detFacture.remiseFacture = det.remiseLivraison;
                detFacture.montantProduit = mntProduit;

                detFacture.beneficeDH = det.prixVente - det.stockPattc;
                detFacture.benepourcentage = det.stockBenifice;

                return detFacture;
            });

            factureData.facture = facture;
            factureData.detFactures = listDetFacture;
            factureData.dataFrom = 'LIVRAISON';
            factureData.listPersonnel = lists.listPersonnel;
            factureData.listRepertoire = lists.listRepertoire;
            factureData.listStock = lists.listStock;

            return factureData;
        } catch (error) {
            console.log(error);
            return null;
        }
    }

    /**
     * Lines added on the update screen only carry `det.stock`; the flat stock fields used by the
     * invoice payload are completed from it (or from the stock list) so the printed line stays correct.
     */
    private enrichDetLivraison(detLivraison: DetLivraison, listStock: Stock[]): DetLivraison {
        const stock: Stock | null = detLivraison.stock ?? listStock.find((item: Stock) => item.id === detLivraison.stockId) ?? null;

        if (!stock) {
            return detLivraison;
        }

        return {
            ...detLivraison,
            stockDesignation: detLivraison.stockDesignation || stock.designation,
            stockPvttc: detLivraison.stockPvttc || stock.pvttc,
            stockPattc: detLivraison.stockPattc || stock.pattc,
            stockBenifice: detLivraison.stockBenifice || stock.benifice,
            stockQteFacturer: detLivraison.stockQteFacturer || stock.qteFacturer
        };
    }

    private livraisonToFacture(livraison: Livraison, facture: Facture): Facture {
        facture.repertoireId = livraison.repertoireId;
        facture.dateBF = new Date(livraison.dateBl);
        facture.dateReglement = new Date(livraison.dateReglement);
        facture.dateReglement2 = livraison.dateReglement2 ? new Date(livraison.dateReglement2) : null;
        facture.dateReglement3 = livraison.dateReglement3 ? new Date(livraison.dateReglement3) : null;
        facture.dateReglement4 = livraison.dateReglement4 ? new Date(livraison.dateReglement4) : null;
        facture.typeReglment = livraison.typeReglment;
        facture.typeReglment2 = livraison.typeReglment2;
        facture.typeReglment3 = livraison.typeReglment3;
        facture.typeReglment4 = livraison.typeReglment4;
        facture.mntReglement = livraison.mntReglement;
        facture.mntReglement2 = livraison.mntReglement2;
        facture.mntReglement3 = livraison.mntReglement3;
        facture.mntReglement4 = livraison.mntReglement4;
        facture.numCheque = livraison.numCheque;
        facture.numCheque2 = livraison.numCheque2;
        facture.numCheque3 = livraison.numCheque3;
        facture.numCheque4 = livraison.numCheque4;
        facture.mantantBF = truncateMontant(livraison.mantantBL);
        facture.livraisonId = livraison.id;

        return facture;
    }

    private async generateNumFacture(facture: Facture): Promise<void> {
        let changeCodeBL: boolean = true;
        let localDate: Date = null != facture.dateBF ? facture.dateBF : new Date();
        let annee: string = localDate.getFullYear().toString().substring(2);

        if (facture.codeBF && facture.codeBF.length > 0) {
            let anneeAncien: string = facture.codeBF.substring(0, 2);
            if (annee === anneeAncien) {
                changeCodeBL = false;
            }
        }

        if (changeCodeBL) {
            let num: number = 0;
            num = await this.getLastNumFacture(facture);

            let codbl: string = num + '';
            let codeBF: string = '';
            if (codbl.length == 1) {
                codeBF = annee + '-000' + num;
            } else if (codbl.length == 2) {
                codeBF = annee + '-00' + num;
            }
            if (codbl.length >= 3) {
                codeBF = annee + '-0' + num;
            }

            facture.numFacture = num;
            facture.codeBF = codeBF;
        }
    }

    private async getLastNumFacture(facture: Facture): Promise<number> {
        try {
            facture.dateBF = mapToDateTimeBackEnd(facture.dateBF);
            const existsObservable = this.factureService.getLastNumFacture(facture).pipe(
                catchError((error) => {
                    console.error('Error in facture last num search observable:', error);
                    return of(1); // Gracefully handle observable errors by returning false
                })
            );
            return await firstValueFrom(existsObservable);
        } catch (error) {
            console.error('Unexpected error checking if facture last num exists:', error);
            return 1;
        }
    }
}
