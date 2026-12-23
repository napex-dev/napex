// The scratch user is in Europe/Paris: 23:30 GMT is 00:30 the next day there.
insert new List<Sb_Formula__c>{
  new Sb_Formula__c(Name = 'late', At__c = Datetime.newInstanceGmt(2026, 12, 31, 23, 30, 0)),
  new Sb_Formula__c(Name = 'noon', At__c = Datetime.newInstanceGmt(2026, 6, 15, 12, 0, 0))
};
for (Sb_Formula__c f : [SELECT Name, AtDay__c, AtText__c, AtHour__c, AtMonth__c FROM Sb_Formula__c ORDER BY Name]) {
  System.debug(f);
}
