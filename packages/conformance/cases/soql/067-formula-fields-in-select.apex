Sb_Parent__c p = new Sb_Parent__c(Name = 'P', Score__c = 4);
insert p;
insert new List<Sb_Formula__c>{
  new Sb_Formula__c(Name = 'full', Amount__c = 10.5, Rate__c = 3, Note__c = 'abc', Day__c = Date.newInstance(2026, 1, 31), Parent__c = p.Id),
  new Sb_Formula__c(Name = 'blank')
};
for (Sb_Formula__c f : [SELECT Name, Total__c, TotalZero__c, Third__c, Price__c, ParentScore__c, Label__c, Reversed__c, HasNote__c, IsMine__c, Due__c FROM Sb_Formula__c ORDER BY Name]) {
  System.debug(f);
}
