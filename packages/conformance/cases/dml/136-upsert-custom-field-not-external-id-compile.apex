// Upsert on a custom field that is not an external id is refused when the script compiles.
Database.upsert(new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'Ued Score') }, Sb_Parent__c.Score__c, false);
