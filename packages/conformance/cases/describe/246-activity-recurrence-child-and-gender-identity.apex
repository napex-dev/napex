// The values of Contact.GenderIdentity, which only a user with the field's permission is described.
Schema.DescribeFieldResult g = Contact.GenderIdentity.getDescribe();
System.debug(g.getType() + ' accessible ' + g.isAccessible() + ' restricted ' + g.isRestrictedPicklist() + ' length ' + g.getLength());
for (Schema.PicklistEntry p : g.getPicklistValues()) System.debug(p.getValue() + ' | ' + p.getLabel() + ' | ' + p.isActive() + ' ' + p.isDefaultValue());
System.debug('values ' + g.getPicklistValues().size());
