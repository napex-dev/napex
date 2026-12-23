// The defaults of a picklist, a text and a number field are in the record a before-insert trigger gets.
insert new Sb_Parent__c(Name = 'Sb State none');
insert new Sb_Parent__c(Name = 'Sb State null', State__c = null, Tier__c = null, Level__c = null);
insert new Sb_Parent__c(Name = 'Sb State set', State__c = 'Held', Tier__c = 'gold', Level__c = 9);
