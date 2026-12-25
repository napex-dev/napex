// Whether a roll-up summary's text filter compares case the way SOQL does.
Sb_Tally__c t = new Sb_Tally__c(Name = 'Sb_case');
insert t;
insert new List<Sb_TallyKid__c>{
    new Sb_TallyKid__c(Tally__c = t.Id, Text__c = 'red,blue'),
    new Sb_TallyKid__c(Tally__c = t.Id, Text__c = 'RED,BLUE'),
    new Sb_TallyKid__c(Tally__c = t.Id, Text__c = 'reD'),
    new Sb_TallyKid__c(Tally__c = t.Id, Text__c = 'Blue')
};
Sb_Tally__c r = [SELECT EqList__c, EqQuoted__c, Has__c, HasNot__c, Starts__c, StartsList__c, NeList__c, HasList__c, HasNotList__c FROM Sb_Tally__c WHERE Id = :t.Id];
System.debug('EqList ' + r.EqList__c);
System.debug('EqQuoted ' + r.EqQuoted__c);
System.debug('Has ' + r.Has__c);
System.debug('HasNot ' + r.HasNot__c);
System.debug('Starts ' + r.Starts__c);
System.debug('StartsList ' + r.StartsList__c);
System.debug('NeList ' + r.NeList__c);
System.debug('HasList ' + r.HasList__c);
System.debug('HasNotList ' + r.HasNotList__c);
System.debug('soql equals ' + [SELECT COUNT() FROM Sb_TallyKid__c WHERE Tally__c = :t.Id AND Text__c = 'RED']);
