// DML on a list of several SObject types saves it in chunks of one type each, in the list's order, and each chunk runs its type's triggers (Sb_MergeLead logs the leads, Trg_Probe the Sb_Trig__c).
Trg_Handler.mode = '';
Lead a = new Lead(LastName = 'a', Company = 'Sb_Merge a');
Sb_Trig__c t = new Sb_Trig__c(Code__c = 'T');
Lead b = new Lead(LastName = 'b', Company = 'Sb_Merge b');
Lead c = new Lead(LastName = 'c', Company = 'Sb_Merge c');
System.debug('--- insert');
insert new List<SObject>{ a, t, b, c };
System.debug('ids ' + (a.Id != null) + ' ' + (t.Id != null) + ' ' + (b.Id != null) + ' ' + (c.Id != null));
System.debug('--- update');
a.Phone = '1';
t.Code__c = 'U';
update new List<SObject>{ a, t };
System.debug('--- delete');
delete new List<SObject>{ t, b };
System.debug('--- all or none, the second chunk fails');
Lead bad = new Lead(LastName = 'bad');
Sb_Trig__c t2 = new Sb_Trig__c(Code__c = 'T2');
try {
    insert new List<SObject>{ t2, bad };
} catch (DmlException e) { System.debug('failed: ' + e.getMessage()); }
System.debug('first chunk kept ' + (t2.Id != null) + ' count ' + [SELECT COUNT() FROM Sb_Trig__c WHERE Code__c = 'T2']);
System.debug('--- not all or none');
Lead bad2 = new Lead(LastName = 'bad2');
Sb_Trig__c t3 = new Sb_Trig__c(Code__c = 'T3');
List<Database.SaveResult> rs = Database.insert(new List<SObject>{ t3, bad2 }, false);
System.debug('results ' + rs[0].isSuccess() + ' ' + rs[1].isSuccess());
