import { DetailBonSortie } from '@/models/detail-bon-sortie';

export function calculerTotalBonSortie(details: DetailBonSortie[]): number {
    return details.reduce((total, detail) => total + (Number(detail.qteSortie) || 0) * (Number(detail.mntProduit) || 0), 0);
}
