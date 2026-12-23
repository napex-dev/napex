// How many parent saves one DML call causes, a kid that moves from one parent to another, and a rule of the grandparent.
List<String> out = new List<String>();
Dml_RollTrace.mute = true;
Sb_RollTop__c top = new Sb_RollTop__c(Name = 'T');
Sb_RollTop__c other = new Sb_RollTop__c(Name = 'U');
insert new List<Sb_RollTop__c>{ top, other };
Sb_Roll__c a = new Sb_Roll__c(Name = 'A', Top__c = top.Id);
Sb_Roll__c b = new Sb_Roll__c(Name = 'B', Top__c = top.Id);
Sb_Roll__c c = new Sb_Roll__c(Name = 'C', Top__c = other.Id);
insert new List<Sb_Roll__c>{ a, b, c };

Dml_RollTrace.mute = false;
System.debug('--- three kids of one roll in one call');
List<Sb_RollKid__c> three = new List<Sb_RollKid__c>{ new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 1), new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 2), new Sb_RollKid__c(Roll__c = a.Id, Amount__c = 3) };
insert three;
System.debug('--- kids of two rolls under two tops in one call');
insert new List<Sb_RollKid__c>{ new Sb_RollKid__c(Roll__c = b.Id, Amount__c = 20), new Sb_RollKid__c(Roll__c = c.Id, Amount__c = 30), new Sb_RollKid__c(Roll__c = b.Id, Amount__c = 40) };
System.debug('--- two kids of one roll updated, one moving the sum');
three[0].Amount__c = 5;
three[1].Label__c = 'same';
update new List<Sb_RollKid__c>{ three[0], three[1] };
System.debug('--- a kid moves from A to B');
three[2].Roll__c = b.Id;
update three[2];
System.debug('--- a kid moves from B to C, under the other top');
three[2].Roll__c = c.Id;
update three[2];
System.debug('--- two kids of one roll deleted in one call');
delete new List<Sb_RollKid__c>{ three[0], three[1] };
Dml_RollTrace.mute = true;

List<Sb_Roll__c> many = new List<Sb_Roll__c>();
// The other top holds C (33) and nine rolls of 97: 906. One more 97 passes its cap of 1000; no roll passes its own cap of 100.
for (Integer i = 0; i < 10; i++) many.add(new Sb_Roll__c(Name = 'M' + i, Top__c = other.Id));
insert many;
List<Sb_RollKid__c> full = new List<Sb_RollKid__c>();
for (Integer i = 0; i < 9; i++) full.add(new Sb_RollKid__c(Roll__c = many[i].Id, Amount__c = 97));
insert full;
out.add('total of the other top ' + [SELECT Total__c FROM Sb_RollTop__c WHERE Id = :other.Id].Total__c);
Database.SaveResult r = Database.insert(new Sb_RollKid__c(Roll__c = many[9].Id, Amount__c = 97), false);
out.add('grandparent rule ok ' + r.isSuccess());
for (Database.Error e : r.getErrors()) out.add('grandparent rule ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
try { insert new Sb_RollKid__c(Roll__c = many[9].Id, Amount__c = 97); out.add('grandparent rule insert ok'); }
catch (DmlException ex) { out.add('grandparent rule insert ' + ex.getMessage()); }
out.add('sum of the last roll ' + [SELECT Sum__c FROM Sb_Roll__c WHERE Id = :many[9].Id].Sum__c);
for (String s : out) System.debug(s);
