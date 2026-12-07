import { APP_MESSAGES } from '@/shared/classes/app-messages';
import { mapToDateTimeBackEnd, toLocalDate } from '@/shared/classes/generic-methods';
import { initObjectStatistiquePrintRequest, StatistiquePrintRequest } from '@/shared/classes/requests/statistique-print-request';
import { LoadingService } from '@/shared/services/loading-service';
import { StatistiqueClient } from '@/models/statistique-client';
import { Repertoire, initObjectRepertoire } from '@/models/repertoire';
import { RepertoireService } from '@/services/repertoire/repertoire-service';
import { StatistiqueService } from '@/services/statistique/statistique-service';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { FloatLabelModule } from 'primeng/floatlabel';
import { RadioButtonModule } from 'primeng/radiobutton';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';

@Component({
    selector: 'app-statistique-component',
    standalone: true,
    imports: [CommonModule, FormsModule, ToastModule, ButtonModule, DatePickerModule, FloatLabelModule, RadioButtonModule, SelectModule],
    templateUrl: './statistique-component.html',
    styleUrl: './statistique-component.scss'
})
export class StatistiqueComponent implements OnInit {
    readonly msg = APP_MESSAGES;

    dateDebut: Date | null = null;
    dateFin: Date | null = null;
    typeEtat = 0;
    repertoireId = 0;
    listClients: StatistiqueClient[] = [];

    constructor(
        private statistiqueService: StatistiqueService,
        private repertoireService: RepertoireService,
        private loadingService: LoadingService,
        private messageService: MessageService
    ) {}

    ngOnInit(): void {
        this.getClients();
    }

    getClients(): void {
        // Use the same repertoire list as the Repertoire screen (search/clients),
        // not the legacy statistics-only client query.
        this.repertoireService.search(initObjectRepertoire()).subscribe({
            next: (data: Repertoire[]) => {
                this.listClients = [
                    { id: 0, designation: this.msg.components.statistique.allClients },
                    ...data
                        .filter((repertoire) => null != repertoire.id)
                        .map((repertoire) => ({
                            id: Number(repertoire.id),
                            designation: repertoire.designation
                        }))
                ];
            },
            error: (error: any) => {
                console.error(error);
                this.messageService.add({
                    severity: 'error',
                    summary: this.msg.summary.labelError,
                    detail: this.msg.messages.messageErrorProduite
                });
            }
        });
    }

    vider(): void {
        this.dateDebut = null;
        this.dateFin = null;
        this.typeEtat = 0;
        this.repertoireId = 0;
    }

    get typeLabel(): string {
        return this.typeEtat === 1
            ? this.msg.components.statistique.livraison
            : this.msg.components.statistique.facture;
    }

    get periodLabel(): string {
        if (!this.dateDebut && !this.dateFin) {
            return this.msg.components.statistique.allDates;
        }
        if (this.dateDebut && this.dateFin) {
            return `${this.formatDate(this.dateDebut)} – ${this.formatDate(this.dateFin)}`;
        }
        return this.formatDate((this.dateDebut ?? this.dateFin) as Date);
    }

    get clientLabel(): string {
        const client = this.listClients.find((item) => item.id === Number(this.repertoireId));
        return client?.designation ?? this.msg.components.statistique.allClients;
    }

    get previewColumns(): readonly string[] {
        return this.typeEtat === 1
            ? this.msg.components.statistique.livraisonColumns
            : this.msg.components.statistique.factureColumns;
    }

    private formatDate(date: Date): string {
        return new Intl.DateTimeFormat('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(date);
    }

    imprimer(): void {
        this.loadingService.show();
        const request: StatistiquePrintRequest = initObjectStatistiquePrintRequest();
        request.type = this.typeEtat;
        request.dateDebut = this.dateDebut ? toLocalDate(mapToDateTimeBackEnd(this.dateDebut)) : null;
        request.dateFin = this.dateFin ? toLocalDate(mapToDateTimeBackEnd(this.dateFin)) : null;
        request.repertoireId = this.repertoireId ? Number(this.repertoireId) : null;

        this.statistiqueService.imprimer(request).subscribe({
            next: (data) => {
                this.openPdfBlob(data);
            },
            error: (error: any) => {
                console.error(error);
                this.loadingService.hide();
                this.messageService.add({
                    severity: 'error',
                    summary: this.msg.summary.labelError,
                    detail: this.msg.messages.messageErrorProduite
                });
            },
            complete: () => {
                this.loadingService.hide();
            }
        });
    }

    private openPdfBlob(data: any): void {
        const file = new Blob([data], { type: 'application/pdf' });
        const fileURL = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = fileURL;
        a.target = '_blank';
        a.click();
    }
}
