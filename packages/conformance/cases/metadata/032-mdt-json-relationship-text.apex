// JSON.deserialize of a custom metadata record whose relationship fields hold text that is no Id, 15 characters long or not.
String text ='{"attributes":{"type":"Sb_Entity__mdt"},"Entity__c":"Opportunity","Field__c":"Sb_Fifteen_F__c",'
    + '"Field__r":{"attributes":{"type":"FieldDefinition"},"Id":"000000000000000AAA","DurableId":"Opportunity.Sb_Fifteen_F__c","QualifiedApiName":"Sb_Fifteen_F__c"}}';
Sb_Entity__mdt r = (Sb_Entity__mdt) JSON.deserialize(text,Sb_Entity__mdt.class);
System.debug(r.Entity__c);
System.debug(r.Field__c);
System.debug(r.Field__r.QualifiedApiName);
System.debug(r.Field__r.DurableId);
List<Sb_NpspItem__mdt> items = (List<Sb_NpspItem__mdt>) JSON.deserialize('[{"Group__c":"Sb_Fifteen_G__c"},{"Group__c":"short"}]', List<Sb_NpspItem__mdt>.class);
System.debug(items[0].Group__c);
System.debug(items[1].Group__c);
