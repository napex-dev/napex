// DescribeFieldResult.isUnique on standard and custom fields.
List<String> out = new List<String>();
out.add('Account.Name ' + Account.Name.getDescribe().isUnique());
out.add('Account.Id ' + Account.Id.getDescribe().isUnique());
out.add('User.Username ' + User.Username.getDescribe().isUnique());
out.add('Sb_Parent__c.Ext__c ' + Sb_Parent__c.Ext__c.getDescribe().isUnique());
out.add('Sb_Parent__c.Name ' + Sb_Parent__c.Name.getDescribe().isUnique());
out.add('Contact.Email ' + Contact.Email.getDescribe().isUnique());
out.add('Profile.Name ' + Profile.Name.getDescribe().isUnique());
out.add('Account.Name caseSensitive ' + Account.Name.getDescribe().isCaseSensitive());
for (String s : out) System.debug(s);
