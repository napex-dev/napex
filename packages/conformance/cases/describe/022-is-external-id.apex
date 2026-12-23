// DescribeFieldResult.isExternalId on standard and custom fields.
List<String> out = new List<String>();
out.add('Account.Name ' + Account.Name.getDescribe().isExternalId());
out.add('Account.Id ' + Account.Id.getDescribe().isExternalId());
out.add('Sb_Rule__c.Req__c ' + Sb_Rule__c.Req__c.getDescribe().isExternalId());
out.add('Sb_Parent__c.Ext__c ' + Sb_Parent__c.Ext__c.getDescribe().isExternalId());
out.add('Contact.Email ' + Contact.Email.getDescribe().isExternalId());
for (String s : out) System.debug(s);
