// The getters of a field describe, a record type info and a DML result read as properties.
Schema.DescribeFieldResult d = Contact.AccountId.getDescribe();
System.debug(d.name);
System.debug(d.label);
System.debug(d.type);
System.debug(d.type == Schema.DisplayType.REFERENCE);
System.debug(d.referenceTo);
System.debug(d.referenceTo[0].getDescribe().name);
System.debug(d.custom);
System.debug(d.length);
System.debug(d.nillable);
System.debug(d.createable);
System.debug(d.updateable);
System.debug(d.accessible);
System.debug(d.calculated);
System.debug(d.relationshipName);
System.debug(d.idLookup);
System.debug(d.encrypted);
System.debug(d.deprecatedAndHidden);
for (Schema.DescribeFieldResult f : new List<Schema.DescribeFieldResult>{ Contact.Id.getDescribe(), Contact.LastName.getDescribe(), Contact.Name.getDescribe(), Contact.Email.getDescribe(), Contact.CreatedDate.getDescribe(), Contact.FirstName.getDescribe(), Account.Name.getDescribe(), Sb_Trig__c.Name.getDescribe(), Sb_Trig__c.Code__c.getDescribe() }) {
    System.debug(f.getName() + ' idLookup=' + f.isIdLookup() + ' encrypted=' + f.isEncrypted() + ' deprecated=' + f.isDeprecatedAndHidden());
}
for (Schema.RecordTypeInfo rt : Account.SObjectType.getDescribe().getRecordTypeInfos()) {
    System.debug(rt.name);
    System.debug(rt.Name + ' ' + rt.developerName + ' ' + rt.recordTypeId + ' ' + rt.active + ' ' + rt.available + ' ' + rt.master + ' ' + rt.defaultRecordTypeMapping);
}
Account a = new Account(Name = 'Sb_props');
Database.SaveResult s = Database.insert(a);
System.debug(s.id == a.Id);
System.debug(s.success);
System.debug(s.errors);
Database.SaveResult failed = Database.insert(new Account(), false);
System.debug(failed.id);
System.debug(failed.success);
Database.UpsertResult u = Database.upsert(a);
System.debug(u.id == a.Id);
System.debug(u.success);
System.debug(u.created);
Database.DeleteResult r = Database.delete(a);
System.debug(r.id == a.Id);
System.debug(r.success);
