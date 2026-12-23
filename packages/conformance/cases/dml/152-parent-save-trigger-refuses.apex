// A trigger of the parent that refuses the parent save, or changes the parent in it.
List<String> out = new List<String>();
Dml_RollTrace.mute = true;
Sb_RollTop__c top = new Sb_RollTop__c(Name = 'T');
insert top;
Sb_Roll__c roll = new Sb_Roll__c(Name = 'R', Top__c = top.Id);
insert roll;

for (String mode : new List<String>{ 'reject', 'rejectField', 'rejectAfter', 'throw' }) {
    Dml_RollTrace.mode = mode;
    Database.SaveResult r = Database.insert(new Sb_RollKid__c(Roll__c = roll.Id, Amount__c = 13), false);
    out.add(mode + ' ok ' + r.isSuccess());
    for (Database.Error e : r.getErrors()) out.add(mode + ' ' + e.getStatusCode() + ' | ' + e.getMessage().replace(roll.Id, '<roll>') + ' | ' + e.getFields());
    try { insert new Sb_RollKid__c(Roll__c = roll.Id, Amount__c = 13); out.add(mode + ' insert ok'); }
    catch (DmlException ex) { out.add(mode + ' insert ' + ex.getDmlType(0) + ' | ' + ex.getDmlFieldNames(0) + ' | ' + ex.getMessage().replace(roll.Id, '<roll>')); }
    out.add(mode + ' kids stored ' + [SELECT COUNT() FROM Sb_RollKid__c]);
    // Each mode starts from a roll without kids.
    Dml_RollTrace.mode = '';
    delete [SELECT Id FROM Sb_RollKid__c];
}

Dml_RollTrace.mode = 'note';
insert new Sb_RollKid__c(Roll__c = roll.Id, Amount__c = 4);
out.add('before trigger of the parent save set ' + [SELECT Note__c FROM Sb_Roll__c WHERE Id = :roll.Id].Note__c);
for (String s : out) System.debug(s);
