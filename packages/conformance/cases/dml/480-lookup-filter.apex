// A required lookup filter on Sb_Pick__c.Picked__c: the picked row's Code__c is on or yes, or the picking row has an Other__c.
// What a save is refused with, and whether an update that leaves the lookup alone is checked again.
Sb_Nest__c good = new Sb_Nest__c(Name = 'lf', Code__c = 'on');
Sb_Nest__c also = new Sb_Nest__c(Name = 'lf', Code__c = 'yes');
Sb_Nest__c bad = new Sb_Nest__c(Name = 'lf', Code__c = 'off');
Sb_Nest__c upper = new Sb_Nest__c(Name = 'lf', Code__c = 'ON');
insert new List<Sb_Nest__c>{ good, also, bad, upper };
List<Sb_Pick__c> rows = new List<Sb_Pick__c>{
    new Sb_Pick__c(Name = 'lf-good', Picked__c = good.Id),
    new Sb_Pick__c(Name = 'lf-also', Picked__c = also.Id),
    new Sb_Pick__c(Name = 'lf-bad', Picked__c = bad.Id),
    new Sb_Pick__c(Name = 'lf-other', Picked__c = bad.Id, Other__c = good.Id),
    new Sb_Pick__c(Name = 'lf-none'),
    new Sb_Pick__c(Name = 'lf-upper', Picked__c = upper.Id)
};
for (Database.SaveResult r : Database.insert(rows, false)) {
    System.debug(r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields());
}
good.Code__c = 'off';
update good;
try {
    update new Sb_Pick__c(Id = rows[0].Id, Name = 'lf-renamed');
    System.debug('unrelated update saved');
} catch (DmlException e) {
    System.debug(e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0) + ' ' + e.getDmlFieldNames(0));
}
try {
    update new Sb_Pick__c(Id = rows[3].Id, Other__c = null);
    System.debug('other emptied saved');
} catch (DmlException e) {
    System.debug(e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0) + ' ' + e.getDmlFieldNames(0));
}
