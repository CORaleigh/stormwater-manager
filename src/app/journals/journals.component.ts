import { Component, ChangeDetectionStrategy } from '@angular/core';
import { StormwaterService } from '../stormwater.service';
import { Journal } from '../journal';
import { DialogService } from "../dialog/dialog.service";
import { Feature } from '../feature';

@Component({
    selector: 'app-journals',
    templateUrl: './journals.component.html',
    styleUrls: ['./journals.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class JournalsComponent {
  constructor(private dialog: DialogService, private stormwater:StormwaterService) { }
  add() {
    let ref = this.dialog.open({data: {title: 'Add Journal Entry'}, width: 's'});
    ref.afterClosed().subscribe((data:Journal) => {
      if (data) {
        let feature = new Feature(data, null);
        this.stormwater.applyEdits(6, [feature], undefined, undefined).subscribe(result => {
          if(result.addResults) {
            if (result.addResults[0].success) {
              this.stormwater.getByObjectId(6, result.addResults[0].objectId).subscribe(result => {
                if (result.features) {
                  if (result.features.length > 0) {
                    let journals: Journal[] = this.stormwater.journals.getValue();
                    journals.push(result.features[0].attributes);
                    this.stormwater.journals.next(journals);                  
                  }
                }
              });
            }
          }
        });
      }
    });
  }
}