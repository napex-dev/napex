insert new List<Sb_Formula__c>{
  new Sb_Formula__c(Name = 'a', Amount__c = 0.1, Rate__c = 0.2),
  new Sb_Formula__c(Name = 'b', Amount__c = 1, Rate__c = 0),
  new Sb_Formula__c(Name = 'c', Amount__c = 2)
};
for (Sb_Formula__c f : [SELECT Name, Total__c, TotalZero__c, Third__c, Ratio__c, Price__c FROM Sb_Formula__c ORDER BY Name]) {
  System.debug(f);
  System.debug(f.Ratio__c);
}
