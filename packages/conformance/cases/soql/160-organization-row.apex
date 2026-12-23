// The org's own row: who made it and when are always set (the values differ per org, so only their presence is shown).
Organization o = [SELECT Id, CreatedById, CreatedBy.Username, CreatedDate, InstanceName, Name, OrganizationType FROM Organization LIMIT 1];
System.debug('created by ' + (o.CreatedById != null) + ' ' + (o.CreatedBy.Username != null));
System.debug('created date ' + (o.CreatedDate != null) + ' ' + (o.CreatedDate < Datetime.now()));
System.debug('instance ' + (o.InstanceName != null));
System.debug('formatted ' + (o.CreatedDate.format() != null));
