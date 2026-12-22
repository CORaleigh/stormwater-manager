import { Component, ChangeDetectionStrategy } from '@angular/core';
import '@esri/calcite-components/components/calcite-dialog';
import { DialogService } from './dialog.service';

/**
 * Renders the dialogs opened through DialogService. Place once in the app
 * layout. Closing with the X, Escape or a click outside dismisses the dialog
 * (afterClosed() emits undefined), as MatDialog did.
 */
@Component({
  selector: 'app-dialog-host',
  template: `
    @for (ref of dialogs.openDialogs; track ref) {
      <calcite-dialog
        open
        modal
        [heading]="ref.data?.title"
        [width]="ref.width"
        (calciteDialogClose)="ref.close()"
      >
        <app-dialog [data]="ref.data" [dialogRef]="ref"></app-dialog>
      </calcite-dialog>
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class DialogHostComponent {
  constructor(public dialogs: DialogService) {}
}
