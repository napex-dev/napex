// A date field whose default is the formula Today() (Opened__c): saved on an insert that leaves it out, kept when set or set to null, and not on `new`.
Sb_Parent__c none = new Sb_Parent__c(Name = 'Sb Open none');
System.debug('new ' + none.Opened__c);
insert none;
Sb_Parent__c given = new Sb_Parent__c(Name = 'Sb Open given', Opened__c = Date.newInstance(2020, 1, 2));
insert given;
Sb_Parent__c blank = new Sb_Parent__c(Name = 'Sb Open null', Opened__c = null);
insert blank;
for (Sb_Parent__c p : [SELECT Name, Opened__c FROM Sb_Parent__c WHERE Id IN :new List<Id>{ none.Id, given.Id, blank.Id } ORDER BY Name]) { // Today() is the day in the org's time zone, not the user's (soql/072).
    System.debug(p.Name + ' ' + (p.Opened__c == Date.valueOf(Datetime.now().format('yyyy-MM-dd', [SELECT TimeZoneSidKey FROM Organization].TimeZoneSidKey)) ? 'today' : String.valueOf(p.Opened__c)));
}
