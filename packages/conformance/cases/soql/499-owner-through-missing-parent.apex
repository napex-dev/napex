// Filters through a parent to its owner, where there is no parent.
Sb_Prior__c p = new Sb_Prior__c(Name = 'Sbt parent');
insert p;
insert new List<Sb_Prior__c>{ new Sb_Prior__c(Name = 'Sbt child', Kin__c = p.Id), new Sb_Prior__c(Name = 'Sbt orphan') };
insert new Task(Subject = 'sbt lone');
for (String cond : new List<String>{
    'Kin__r.Owner.Name = null',
    'Kin__r.Owner.Name != null',
    'Kin__r.Owner.Name != \'x\'',
    'Kin__r.Owner.Name = \'x\' OR Name = \'Sbt orphan\'',
    'NOT Kin__r.Owner.Name = \'x\'',
    'Kin__r.Name = null',
    'Kin__r.Name = \'x\' OR Name = \'Sbt orphan\''
}) {
    List<String> names = new List<String>();
    for (Sb_Prior__c r : Database.query('SELECT Name FROM Sb_Prior__c WHERE Name LIKE \'Sbt%\' AND (' + cond + ') ORDER BY Name')) names.add(r.Name);
    System.debug(cond + ' -> ' + String.join(names, ','));
}
System.debug([SELECT COUNT() FROM Task WHERE Subject = 'sbt lone' AND What.Name = null]);
System.debug([SELECT COUNT() FROM Task WHERE What.Name = 'x' OR Subject = 'sbt lone']);
delete [SELECT Id FROM Sb_Prior__c WHERE Name LIKE 'Sbt%'];
delete [SELECT Id FROM Task WHERE Subject = 'sbt lone'];
