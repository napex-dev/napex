// flow formulas read derived fields: say what the case shows, then show each value with System.debug, one per line.
Contact ada = new Contact(FirstName = 'Ada', LastName = 'SbLovelace', MailingCity = 'London');
Contact bare = new Contact(LastName = 'SbBare');
insert new List<Contact>{ ada, bare };
Lead grace = new Lead(FirstName = 'Grace', LastName = 'SbHopper', Company = 'Sb');
insert grace;
User me = [SELECT Name FROM User WHERE Id = :UserInfo.getUserId()];
insert new List<Sb_Reader__c>{
    new Sb_Reader__c(Name = 'full', Contact__c = ada.Id, Lead__c = grace.Id, User__c = me.Id),
    new Sb_Reader__c(Name = 'bare', Contact__c = bare.Id),
    new Sb_Reader__c(Name = 'none')
};
for (Sb_Reader__c r : [SELECT Name, Got__c, Users__c, Contact__r.Name, Lead__r.Name FROM Sb_Reader__c ORDER BY Name]) {
    System.debug(r.Name + ' flow ' + r.Got__c);
    System.debug(r.Name + ' soql ' + r.Contact__r?.Name + '|' + r.Lead__r?.Name);
    System.debug(r.Name + ' users ' + r.Users__c?.replace(me.Name, 'me'));
}
