// Lookup filters on a picklist whose labels differ from its values: does a filter's value name the label or the value?
// Shade__c: the value wet is labelled Damp, the value Damp is labelled Soaked, Plain is both.
List<String> shades = new List<String>{ 'wet', 'Damp', 'Plain', 'Soaked', null };
List<Sb_Nest__c> rows = new List<Sb_Nest__c>();
for (String shade : shades) rows.add(new Sb_Nest__c(Name = 'shade', Shade__c = shade));
insert rows;
List<Sb_Pick__c> picks = new List<Sb_Pick__c>();
List<String> names = new List<String>();
for (Integer i = 0; i < shades.size(); i++) {
    picks.add(new Sb_Pick__c(Name = 'shade', Shaded__c = rows[i].Id));
    names.add('equals Damp, holds ' + shades[i]);
    picks.add(new Sb_Pick__c(Name = 'shade', Unshaded__c = rows[i].Id));
    names.add('notEqual Damp, holds ' + shades[i]);
    picks.add(new Sb_Pick__c(Name = 'shade', Soaked__c = rows[i].Id));
    names.add('contains oak, holds ' + shades[i]);
    picks.add(new Sb_Pick__c(Name = 'shade', Dried__c = rows[i].Id));
    names.add('notContain oak, holds ' + shades[i]);
}
List<Database.SaveResult> results = Database.insert(picks, false);
for (Integer i = 0; i < results.size(); i++) {
    System.debug(names[i] + ' : ' + (results[i].isSuccess() ? 'saved' : String.valueOf(results[i].getErrors()[0].getStatusCode())));
}
// wet is a value and no entry's label.
List<Sb_Shade__c> marks = new List<Sb_Shade__c>();
List<String> marked = new List<String>();
for (Integer i = 0; i < shades.size(); i++) {
    marks.add(new Sb_Shade__c(Name = 'shade', Wet__c = rows[i].Id));
    marked.add('equals wet, holds ' + shades[i]);
    marks.add(new Sb_Shade__c(Name = 'shade', Unwet__c = rows[i].Id));
    marked.add('notEqual wet, holds ' + shades[i]);
    marks.add(new Sb_Shade__c(Name = 'shade', Both__c = rows[i].Id));
    marked.add('equals wet or Soaked, holds ' + shades[i]);
}
List<Database.SaveResult> saved = Database.insert(marks, false);
for (Integer i = 0; i < saved.size(); i++) {
    System.debug(marked[i] + ' : ' + (saved[i].isSuccess() ? 'saved' : String.valueOf(saved[i].getErrors()[0].getStatusCode())));
}
