# Test permissions

Napex checks access as the org does, so you can test who may do what without deploying.

The default user is an administrator and is never refused. Run the code as someone else.

## 1. Check that a user is refused

```apex
Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
User u = new User(LastName = 'Limited', Alias = 'lim', Email = 'lim@example.com', Username = 'lim@example.com.test',
    ProfileId = p.Id, TimeZoneSidKey = 'GMT', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }

System.runAs(u) {
    Assert.isFalse(Schema.SObjectType.Invoice__c.isAccessible());
}
```

## 2. Give access, and check again

`Invoice_Editor` is a permission set in your source:

```apex
PermissionSet ps = [SELECT Id FROM PermissionSet WHERE Name = 'Invoice_Editor'];
System.runAs(new User(Id = UserInfo.getUserId())) {
    insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = ps.Id);
}
System.runAs(u) { insert new Invoice__c(); }
```

[Permissions and sharing](../reference/permissions.md) has the rules.
