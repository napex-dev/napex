List<String> out = new List<String>();
Sb_Parent__c first = new Sb_Parent__c(Name = 'U1', Ext__c = 'Dup-1');
insert first;
try { insert new Sb_Parent__c(Name = 'U2', Ext__c = 'Dup-1'); out.add('same ok'); }
catch (DmlException e) { out.add('same ' + e.getDmlStatusCode(0) + ' fields ' + e.getDmlFieldNames(0) + ' | ' + e.getMessage().replace(first.Id, '<first>')); }
try { insert new Sb_Parent__c(Name = 'U3', Ext__c = 'dup-1'); out.add('case ok'); }
catch (DmlException e) { out.add('case ' + e.getDmlStatusCode(0) + ' | ' + e.getMessage().replace(first.Id, '<first>')); }
insert new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'N1'), new Sb_Parent__c(Name = 'N2') };
out.add('nulls ok');
Sb_Parent__c other = new Sb_Parent__c(Name = 'U4', Ext__c = 'Other-1');
insert other;
other.Ext__c = 'Dup-1';
try { update other; out.add('update ok'); }
catch (DmlException e) { out.add('update ' + e.getDmlStatusCode(0) + ' | ' + e.getMessage().replace(first.Id, '<first>').replace(other.Id, '<other>')); }
List<Database.SaveResult> rs = Database.insert(new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'B1', Ext__c = 'batch-1'), new Sb_Parent__c(Name = 'B2', Ext__c = 'batch-1'), new Sb_Parent__c(Name = 'B3', Ext__c = 'batch-2') }, false);
for (Database.SaveResult r : rs) {
    String err = r.isSuccess() ? '' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getFields() + ' ' + r.getErrors()[0].getMessage().replaceAll('a[0-9A-Za-z]{17}', '<id>');
    out.add('batch ' + r.isSuccess() + ' ' + err);
}
try { insert new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'A1', Ext__c = 'allornone'), new Sb_Parent__c(Name = 'A2', Ext__c = 'allornone') }; out.add('all-or-none ok'); }
catch (DmlException e) { out.add('all-or-none ' + e.getNumDml() + ' row ' + e.getDmlIndex(0) + ' ' + e.getDmlStatusCode(0) + ' | ' + e.getMessage()); }
out.add('allornone rows ' + [SELECT COUNT() FROM Sb_Parent__c WHERE Ext__c = 'allornone']);
first.Ext__c = 'Dup-1';
update first;
out.add('update to own value ok');
out.add('final Dup-1 rows ' + [SELECT COUNT() FROM Sb_Parent__c WHERE Ext__c = 'Dup-1']);
for (String s : out) System.debug(s);
