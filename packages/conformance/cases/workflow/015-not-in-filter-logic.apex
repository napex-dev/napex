// NOT in a workflow rule's filter logic (Sb_Wf_Not): Code__c starts with NOTL AND NOT (Amount__c >= 50 OR Mode__c equals C), with blank fields.
void step(Sb_Wf__c r) {
    System.debug(r.Name + ' -> ' + [SELECT Note__c FROM Sb_Wf__c WHERE Id = :r.Id].Note__c);
}
List<Sb_Wf__c> rows = new List<Sb_Wf__c>{
    new Sb_Wf__c(Name = '1 both blank', Code__c = 'NOTL'),
    new Sb_Wf__c(Name = '2 neither met', Code__c = 'NOTL', Amount__c = 1, Mode__c = 'A'),
    new Sb_Wf__c(Name = '3 amount met', Code__c = 'NOTL', Amount__c = 50),
    new Sb_Wf__c(Name = '4 mode met', Code__c = 'NOTL', Mode__c = 'C'),
    new Sb_Wf__c(Name = '5 code not met', Code__c = 'XNOTL')
};
insert rows;
for (Sb_Wf__c r : rows) step(r);
