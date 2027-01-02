// 450 children under one parent, then under 250 parents: when the parent is saved and what its roll-up shows, on insert, update and delete, and before-save flows that read the parent.
Dml_Batch.reset();
Sb_Parent__c one = new Sb_Parent__c(Name = 'one');
insert one;
List<Sb_Child__c> children(Integer count, String prefix) {
    List<Sb_Child__c> out = new List<Sb_Child__c>();
    for (Integer i = 0; i < count; i++) out.add(new Sb_Child__c(Kind__c = Dml_Batch.code(prefix, i), Amount__c = 1));
    return out;
}
void total(String title) {
    List<AggregateResult> sums = [SELECT SUM(Children__c) c, SUM(Total__c) t, COUNT(Id) n FROM Sb_Parent__c];
    System.debug(title + ' children ' + sums[0].get('c') + ' total ' + sums[0].get('t') + ' parents ' + sums[0].get('n'));
}
List<Sb_Child__c> kids = children(450, 'k');
for (Sb_Child__c k : kids) k.Parent__c = one.Id;
insert kids;
total('inserted');
for (Sb_Child__c k : kids) k.Amount__c = 2;
update kids;
total('updated');
delete kids;
total('deleted');
System.debug('--- 250 parents');
Dml_Batch.runs = 0;
List<Sb_Parent__c> parents = new List<Sb_Parent__c>();
for (Integer i = 0; i < 250; i++) parents.add(new Sb_Parent__c(Name = Dml_Batch.code('p', i)));
Dml_Batch.quietly('insert', parents);
kids = children(250, 'k');
for (Integer i = 0; i < 250; i++) kids[i].Parent__c = parents[i].Id;
insert kids;
total('inserted');
delete parents;
total('parents deleted');
System.debug('--- a before-save flow with a Get Records');
Dml_Batch.runs = 0;
Dml_Batch.limitsToo = true;
Dml_Batch.enabled = true;
kids = children(250, 'k');
for (Sb_Child__c k : kids) { k.Parent__c = one.Id; k.Kind__c = 'gr-base'; }
insert kids;
System.debug('--- 200 children moved to 200 other parents, so one batch changes 400');
Dml_RollTrace.mute = true;
Dml_Batch.enabled = false;
Dml_Batch.limitsToo = false;
Sb_RollTop__c top = new Sb_RollTop__c(Name = 'top');
insert top;
List<Sb_Roll__c> rolls = new List<Sb_Roll__c>();
for (Integer i = 0; i < 500; i++) rolls.add(new Sb_Roll__c(Name = Dml_Batch.code('o', i), Note__c = Dml_Batch.code('o', i), Top__c = top.Id));
insert rolls;
List<Sb_RollKid__c> movers = new List<Sb_RollKid__c>();
for (Integer i = 0; i < 250; i++) movers.add(new Sb_RollKid__c(Roll__c = rolls[i].Id, Amount__c = 1));
insert movers;
Dml_Batch.reset();
for (Integer i = 0; i < 250; i++) movers[i].Roll__c = rolls[250 + i].Id;
update movers;
