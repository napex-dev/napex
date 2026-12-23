// getLabelPlural of an object and getInlineHelpText of a field, from source: a field without help text answers null.
Schema.DescribeSObjectResult d = Sb_Rec__c.SObjectType.getDescribe();
System.debug(d.getLabel());
System.debug(d.getLabelPlural());
Map<String, Schema.SObjectField> fields = d.fields.getMap();
System.debug(fields.get('Help__c').getDescribe().getInlineHelpText());
System.debug(fields.get('Mode__c').getDescribe().getInlineHelpText());
System.debug(fields.get('Mode__c').getDescribe().getInlineHelpText() == null);
System.debug(fields.get('Name').getDescribe().getInlineHelpText() == null);
System.debug(Schema.SObjectType.Sb_Alert__c.getLabelPlural());
// The Id of a standard object has no help text.
System.debug(Account.Id.getDescribe().getInlineHelpText());
System.debug(User.Id.getDescribe().getInlineHelpText());
System.debug(Sb_Rec__c.Id.getDescribe().getInlineHelpText());
