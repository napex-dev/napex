List<String> out = new List<String>();
List<Sb_Entry__c> rows = new List<Sb_Entry__c>{
    new Sb_Entry__c(Name = 'hit', Status__c = 'go', Amount__c = 10),
    new Sb_Entry__c(Name = 'low', Status__c = 'go', Amount__c = 5),
    new Sb_Entry__c(Name = 'stop', Status__c = 'stop', Amount__c = 10),
    new Sb_Entry__c(Name = 'blank', Status__c = 'go'),
    new Sb_Entry__c(Name = 'big', Status__c = 'x', Amount__c = 200),
    new Sb_Entry__c(Name = 'vip', Status__c = 'vip', Amount__c = 1),
    new Sb_Entry__c(Name = 'small', Status__c = 'x', Amount__c = 50),
    new Sb_Entry__c(Name = 'none')
};
insert rows;
for (Sb_Entry__c x : [SELECT Name, Gated__c, ByFormula__c FROM Sb_Entry__c ORDER BY Name]) out.add('A ' + x.Name + ' gated=' + x.Gated__c + ' formula=' + x.ByFormula__c);
Sb_Entry__c low = [SELECT Id FROM Sb_Entry__c WHERE Name = 'low'];
update new Sb_Entry__c(Id = low.Id, Amount__c = 6);
out.add('B low raised gated=' + [SELECT Gated__c FROM Sb_Entry__c WHERE Id = :low.Id].Gated__c);
update new Sb_Entry__c(Id = low.Id, Amount__c = 4, Gated__c = null);
out.add('C low lowered gated=' + [SELECT Gated__c FROM Sb_Entry__c WHERE Id = :low.Id].Gated__c);
for (String s : out) System.debug(s);
