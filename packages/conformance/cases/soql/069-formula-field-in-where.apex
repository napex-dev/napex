insert new List<Sb_Formula__c>{
  new Sb_Formula__c(Name = 'one', Amount__c = 1, Rate__c = 2),
  new Sb_Formula__c(Name = 'five', Amount__c = 5, Rate__c = 2),
  new Sb_Formula__c(Name = 'ten', Amount__c = 10, Rate__c = 2),
  new Sb_Formula__c(Name = 'none')
};
System.debug([SELECT Name FROM Sb_Formula__c WHERE Total__c > 5 ORDER BY Total__c DESC]);
System.debug([SELECT Name FROM Sb_Formula__c WHERE Total__c = null]);
System.debug([SELECT Name FROM Sb_Formula__c WHERE HasNote__c = false ORDER BY Name]);
