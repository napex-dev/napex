// The values of Contact.Pronouns, which only a user with the field's permission is described.
Schema.DescribeFieldResult p = Contact.Pronouns.getDescribe();
System.debug(p.getType() + ' accessible ' + p.isAccessible() + ' restricted ' + p.isRestrictedPicklist() + ' length ' + p.getLength() + ' label ' + p.getLabel() + ' ' + p.isNillable() + p.isCreateable() + p.isUpdateable());
for (Schema.PicklistEntry e : p.getPicklistValues()) System.debug(e.getValue() + ' | ' + e.getLabel() + ' | ' + e.isActive() + ' ' + e.isDefaultValue());
System.debug('values ' + p.getPicklistValues().size());
