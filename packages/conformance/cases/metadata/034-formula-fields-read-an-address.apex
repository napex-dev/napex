// formula fields read an address: say what the case shows, then show each value with System.debug, one per line.
Contact none = new Contact(LastName = 'SbNone');
Contact city = new Contact(LastName = 'SbCity', MailingCity = 'London');
Contact placed = new Contact(LastName = 'SbPlaced', MailingLatitude = 1, MailingLongitude = 1);
insert new List<Contact>{ none, city, placed };
for (Contact c : new List<Contact>{ none, city, placed }) {
    Sb_Reader__c r = new Sb_Reader__c(Name = 'ok', Contact__c = c.Id);
    insert r;
    r = [SELECT Held__c, Far__c FROM Sb_Reader__c WHERE Id = :r.Id];
    System.debug(r.Held__c + ' ' + r.Far__c);
    try {
        insert new Sb_Reader__c(Name = 'refuse', Contact__c = c.Id);
        System.debug('saved');
    } catch (DmlException e) {
        System.debug(e.getDmlType(0).name() + ' ' + e.getDmlMessage(0));
    }
}
