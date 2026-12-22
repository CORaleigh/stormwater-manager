import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { DialogRef } from './dialog.service';
import { Impervious } from '../impervious';
import { Journal } from '../journal';
import { Credit } from '../credit';
import { Account } from '../account';

@Component({
    selector: 'app-dialog',
    templateUrl: './dialog.component.html',
    styleUrls: ['./dialog.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})

/** Content of a dialog opened through DialogService; `data.title` picks the form. */
export class DialogComponent {
    @Input() data: any = {};
    @Input({ required: true }) dialogRef!: DialogRef;

    imperviousSubmitted(impervious:Impervious) {
      this.dialogRef.close(impervious);
    }
    creditSubmitted(credit:Credit) {
      this.dialogRef.close(credit);
    }    
    journalSubmitted(journal:Journal) {
      this.dialogRef.close(journal);
    }    

    apportionmentClosed(event: any) {
      this.dialogRef.close();
    }
    accountSubmitted(account:Account) {
      this.dialogRef.close(account)
    }
    confirmed(confirmed:boolean) {
      this.dialogRef.close(confirmed);
    }
}
