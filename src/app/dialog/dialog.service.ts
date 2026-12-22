import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

export interface DialogConfig {
  /** Passed to DialogComponent; `data.title` picks the content and is the dialog heading. */
  data: any;
  /** calcite-dialog width. Defaults to "s" for confirmations, otherwise "m". */
  width?: 's' | 'm' | 'l';
}

/** Handle to an open dialog, like MatDialogRef. */
export class DialogRef<R = any> {
  private readonly closed$ = new Subject<R | undefined>();
  private isClosed = false;

  constructor(
    private readonly service: DialogService,
    public readonly data: any,
    public readonly width: 's' | 'm' | 'l',
  ) {}

  /** Closes the dialog. afterClosed() emits the result (undefined when dismissed). */
  close(result?: R): void {
    if (this.isClosed) {
      return;
    }
    this.isClosed = true;
    this.service.remove(this);
    this.closed$.next(result);
    this.closed$.complete();
  }

  afterClosed(): Observable<R | undefined> {
    return this.closed$.asObservable();
  }
}

/**
 * Opens dialogs rendered by DialogHostComponent as calcite-dialog elements.
 * Replaces MatDialog: `open(config).afterClosed().subscribe(result => ...)`.
 */
@Injectable({ providedIn: 'root' })
export class DialogService {
  /** Dialogs currently open, oldest first. Read by DialogHostComponent. */
  openDialogs: DialogRef[] = [];

  open<R = any>(config: DialogConfig): DialogRef<R> {
    const defaultWidth = config.data?.title === 'Confirm' ? 's' : 'm';
    const ref = new DialogRef<R>(this, config.data, config.width ?? defaultWidth);
    this.openDialogs = [...this.openDialogs, ref];
    return ref;
  }

  /** Called by DialogRef.close(). */
  remove(ref: DialogRef): void {
    this.openDialogs = this.openDialogs.filter((d) => d !== ref);
  }
}
