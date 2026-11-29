import { TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { Observable, of } from 'rxjs';

import { DetLivraison, initObjectDetLivraison } from '@/models/det-livraison';
import { initObjectLivraison, Livraison } from '@/models/livraison';
import { initObjectStock, Stock } from '@/models/stock';
import { FactureService } from '@/services/facture/facture-service';
import { FactureLists, LivraisonFactureService } from '@/services/livraison/livraison-facture-service';
import { APP_MESSAGES } from '@/shared/classes/app-messages';

function stockTest2(): Stock {
    return {
        ...initObjectStock(),
        id: BigInt(2),
        designation: 'Test2',
        pvttc: 60,
        pattc: 50,
        benifice: 20,
        qteFacturer: 3
    };
}

function livraisonSaved(): Livraison {
    return {
        ...initObjectLivraison(),
        id: BigInt(5),
        repertoireId: BigInt(2),
        dateBl: new Date(2026, 0, 5),
        sysDate: new Date(2026, 0, 5),
        dateReglement: new Date(2026, 0, 6),
        typeReglment: 1,
        mntReglement: 108,
        mantantBL: 108,
        numCheque: ''
    };
}

/** Shaped like a line created on the update screen: only `stock` is populated. */
function detWithStockOnly(): DetLivraison {
    return {
        ...initObjectDetLivraison(),
        stockId: BigInt(2),
        qteLivrer: 2,
        prixVente: 60,
        remiseLivraison: 10,
        montantProduit: 108,
        stock: stockTest2()
    };
}

function factureLists(listStock: Stock[] = [stockTest2()]): FactureLists {
    return { listPersonnel: [], listRepertoire: [], listStock };
}

describe('LivraisonFactureService', () => {
    let service: LivraisonFactureService;
    let messageService: MessageService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                LivraisonFactureService,
                MessageService,
                {
                    provide: FactureService,
                    useValue: {
                        getLastNumFacture: (): Observable<number> => of(7)
                    }
                }
            ]
        });

        service = TestBed.inject(LivraisonFactureService);
        messageService = TestBed.inject(MessageService);
        spyOn(messageService, 'add');
    });

    it('rejects a livraison that is not saved yet', async () => {
        const livraison: Livraison = { ...initObjectLivraison(), id: null };

        expect(await service.buildFactureData(livraison, [detWithStockOnly()], factureLists())).toBeNull();
        expect(messageService.add).toHaveBeenCalledWith(jasmine.objectContaining({ detail: APP_MESSAGES.components.livraison.errors.noLivraison }));
    });

    it('rejects a livraison without detail lines', async () => {
        expect(await service.buildFactureData(livraisonSaved(), [], factureLists())).toBeNull();
        expect(messageService.add).toHaveBeenCalledWith(jasmine.objectContaining({ detail: APP_MESSAGES.components.livraison.errors.noDetLivraison }));
    });

    it('copies the client, the dates and the payment fields onto the facture', async () => {
        const data = await service.buildFactureData(livraisonSaved(), [detWithStockOnly()], factureLists());

        expect(data).not.toBeNull();
        expect(data!.dataFrom).toBe('LIVRAISON');
        expect(data!.facture.repertoireId).toEqual(BigInt(2));
        expect(data!.facture.livraisonId).toEqual(BigInt(5));
        expect(data!.facture.dateBF instanceof Date).toBeTrue();
        expect(data!.facture.dateReglement).toEqual(new Date(2026, 0, 6));
        expect(data!.facture.typeReglment).toBe(1);
        expect(data!.facture.mntReglement).toBe(108);
        expect(data!.facture.mantantBF).toBe(108);
        expect(data!.facture.numFacture).toBe(7);
        expect(data!.facture.codeBF).toBe('26-0007');
    });

    it('passes the reference lists through to the dialog payload', async () => {
        const lists: FactureLists = factureLists();
        const data = await service.buildFactureData(livraisonSaved(), [detWithStockOnly()], lists);

        expect(data!.listStock).toBe(lists.listStock);
        expect(data!.listPersonnel).toBe(lists.listPersonnel);
        expect(data!.listRepertoire).toBe(lists.listRepertoire);
    });

    it('builds the invoice line and completes the stock fields from det.stock', async () => {
        const data = await service.buildFactureData(livraisonSaved(), [detWithStockOnly()], factureLists());
        const detFacture = data!.detFactures[0];

        expect(data!.detFactures.length).toBe(1);
        expect(detFacture.stockId).toEqual(BigInt(2));
        expect(detFacture.stockDesignation).toBe('Test2');
        expect(detFacture.stockPvttc).toBe(60);
        expect(detFacture.stockQteFacturer).toBe(3);
        expect(detFacture.qteFacturer).toBe(2);
        expect(detFacture.prixVente).toBe(60);
        expect(detFacture.remiseFacture).toBe(10);
        expect(detFacture.montantProduit).toBe(108);
        expect(detFacture.beneficeDH).toBe(10);
        expect(detFacture.benepourcentage).toBe(20);
    });

    it('truncates the copied total and re-splits the copied payments', async () => {
        const livraison: Livraison = { ...livraisonSaved(), mantantBL: 108.56, mntReglement: 108.56 };

        const data = await service.buildFactureData(livraison, [detWithStockOnly()], factureLists());

        expect(data!.facture.mantantBF).toBe(108);
        expect(data!.facture.mntReglement).toBe(108);
    });

    it('keeps the full price on a facturer100 line with a 100% remise', async () => {
        const livraison: Livraison = { ...livraisonSaved(), facturer100: true };
        const det: DetLivraison = { ...detWithStockOnly(), remiseLivraison: 100, montantProduit: 0 };

        const data = await service.buildFactureData(livraison, [det], factureLists());

        expect(data!.facture.facturer100).toBeTrue();
        expect(data!.detFactures[0].montantProduit).toBe(120);
    });
});
