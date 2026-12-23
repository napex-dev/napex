// A formula field that reads $Label: queried, and read on an unsaved record after recalculation.
Sb_Place__c p = new Sb_Place__c(Name = 'Berlin');
insert p;
System.debug([SELECT Greeting__c FROM Sb_Place__c WHERE Id = :p.Id].Greeting__c);
Sb_Place__c fresh = new Sb_Place__c(Name = 'Rome');
Formula.recalculateFormulas(new List<Sb_Place__c>{ fresh });
System.debug(fresh.Greeting__c);
