// Criteria items with a filter logic: Code__c starts with IT AND (Amount__c >= 50 OR Mode__c equals C). Which records meet them, with the operations startsWith, greaterOrEqual and equals, and a blank field.
void step(String title, Sb_Wf__c r) {
    System.debug(title + ' -> ' + [SELECT Note__c FROM Sb_Wf__c WHERE Id = :r.Id].Note__c);
}
List<Sb_Wf__c> rows = new List<Sb_Wf__c>{
    new Sb_Wf__c(Name = '1', Code__c = 'ITEM', Amount__c = 50, Mode__c = 'A'),
    new Sb_Wf__c(Name = '2', Code__c = 'ITEM', Amount__c = 49.99, Mode__c = 'A'),
    new Sb_Wf__c(Name = '3', Code__c = 'ITEM', Amount__c = 1, Mode__c = 'C'),
    new Sb_Wf__c(Name = '4', Code__c = 'it', Amount__c = 90, Mode__c = 'C'),
    new Sb_Wf__c(Name = '5', Code__c = 'XIT', Amount__c = 90, Mode__c = 'C'),
    new Sb_Wf__c(Name = '6', Code__c = 'ITEM', Mode__c = 'B'),
    new Sb_Wf__c(Name = '7', Code__c = null, Amount__c = 90, Mode__c = 'C')
};
insert rows;
for (Sb_Wf__c r : rows) step(r.Name + ' ' + r.Code__c + ' ' + r.Amount__c + ' ' + r.Mode__c, r);
