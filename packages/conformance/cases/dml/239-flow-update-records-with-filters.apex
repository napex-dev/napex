List<String> out = new List<String>();
// one match
insert new List<Sb_Flow__c>{ new Sb_Flow__c(Name = 't_one', Mode__c = 'plain', Note__c = 'orig'), new Sb_Flow__c(Name = 'x_other', Mode__c = 'plain', Note__c = 'orig') };
insert new Sb_Flow__c(Name = 'run', Mode__c = 'updf_one');
out.add('A one ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name = 't_one' AND Note__c = 'upd'] + ' ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name = 'x_other' AND Note__c = 'orig']);
// many matches, one DML statement
insert new List<Sb_Flow__c>{ new Sb_Flow__c(Name = 'm1', Mode__c = 't_many', Note__c = 'orig'), new Sb_Flow__c(Name = 'm2', Mode__c = 't_many', Note__c = 'orig'), new Sb_Flow__c(Name = 'm3', Mode__c = 't_many', Note__c = 'orig'), new Sb_Flow__c(Name = 'm4', Mode__c = 'keep', Note__c = 'orig') };
Integer d0 = Limits.getDmlStatements();
insert new Sb_Flow__c(Name = 'run', Mode__c = 'updf_many');
out.add('B many dml ' + (Limits.getDmlStatements() - d0));
out.add('B many updated ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Mode__c = 't_many' AND Note__c = 'upd'] + ' kept ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Mode__c = 'keep' AND Note__c = 'orig']);
// no match
Integer d1 = Limits.getDmlStatements();
insert new Sb_Flow__c(Name = 'run', Mode__c = 'updf_none');
out.add('C none dml ' + (Limits.getDmlStatements() - d1));
out.add('C none updated ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Note__c = 'upd' AND Name = 'x_other']);
// $Record.Id
Sb_Flow__c self = new Sb_Flow__c(Name = 'self', Mode__c = 'updf_rec', Note__c = 'orig');
insert self;
out.add('D record id ' + [SELECT Note__c FROM Sb_Flow__c WHERE Id = :self.Id].Note__c);
// a variable
insert new Sb_Flow__c(Name = 't_var', Mode__c = 'plain', Note__c = 'orig');
insert new Sb_Flow__c(Name = 'run', Mode__c = 'updf_var', Note__c = 't_var');
out.add('E variable ' + [SELECT Note__c FROM Sb_Flow__c WHERE Name = 't_var'].Note__c);
// and
insert new List<Sb_Flow__c>{ new Sb_Flow__c(Name = 't_and', Mode__c = 'plain', Note__c = 'yes'), new Sb_Flow__c(Name = 't_and', Mode__c = 'plain', Note__c = 'no'), new Sb_Flow__c(Name = 'o_and', Mode__c = 'plain', Note__c = 'yes') };
insert new Sb_Flow__c(Name = 'run', Mode__c = 'updf_and');
out.add('F and ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name = 't_and' AND Note__c = 'upd'] + ' ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name = 't_and' AND Note__c = 'no'] + ' ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name = 'o_and' AND Note__c = 'yes']);
// or
insert new List<Sb_Flow__c>{ new Sb_Flow__c(Name = 't_or1', Mode__c = 'plain', Note__c = 'orig'), new Sb_Flow__c(Name = 't_or2', Mode__c = 'plain', Note__c = 'orig'), new Sb_Flow__c(Name = 't_or3', Mode__c = 'plain', Note__c = 'orig') };
insert new Sb_Flow__c(Name = 'run', Mode__c = 'updf_or');
out.add('G or ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name IN ('t_or1', 't_or2') AND Note__c = 'upd'] + ' ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name = 't_or3' AND Note__c = 'orig']);
for (String s : out) System.debug(s);
