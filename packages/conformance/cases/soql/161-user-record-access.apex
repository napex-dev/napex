// UserRecordAccess: what the running user may do with each record, one row per record asked for.
List<Account> accounts = new List<Account>{ new Account(Name = 'Access A'), new Account(Name = 'Access B') };
insert accounts;
Set<Id> ids = new Map<Id, Account>(accounts).keySet();
List<UserRecordAccess> rows = [SELECT RecordId, HasReadAccess, HasEditAccess, HasDeleteAccess, HasTransferAccess, HasAllAccess, MaxAccessLevel FROM UserRecordAccess WHERE UserId = :UserInfo.getUserId() AND RecordId IN :ids ORDER BY RecordId];
System.debug('rows ' + rows.size());
System.debug('read ' + rows[0].HasReadAccess);
System.debug('edit ' + rows[0].HasEditAccess);
System.debug('delete ' + rows[0].HasDeleteAccess);
System.debug('transfer ' + rows[0].HasTransferAccess);
System.debug('all ' + rows[0].HasAllAccess);
System.debug('max ' + rows[0].MaxAccessLevel);
System.debug('id match ' + ids.contains(rows[0].RecordId));
System.debug('delete true ' + [SELECT RecordId FROM UserRecordAccess WHERE UserId = :UserInfo.getUserId() AND RecordId IN :ids AND HasDeleteAccess = TRUE].size());
delete accounts[0];
System.debug('after delete ' + [SELECT RecordId, HasReadAccess FROM UserRecordAccess WHERE UserId = :UserInfo.getUserId() AND RecordId IN :ids].size());
System.debug('missing ' + [SELECT RecordId, HasReadAccess FROM UserRecordAccess WHERE UserId = :UserInfo.getUserId() AND RecordId = '001000000000001AAA'].size());
System.debug('single ' + [SELECT RecordId, HasReadAccess FROM UserRecordAccess WHERE UserId = :UserInfo.getUserId() AND RecordId = :accounts[1].Id].size());
Task task = new Task(Subject = 'Access Task');
insert task;
Contact contact = new Contact(LastName = 'Access Contact');
insert contact;
for (Id other : new List<Id>{ UserInfo.getUserId(), task.Id, contact.Id, UserInfo.getProfileId() }) {
    UserRecordAccess a = [SELECT RecordId, HasReadAccess, HasEditAccess, HasDeleteAccess, HasTransferAccess, HasAllAccess, MaxAccessLevel FROM UserRecordAccess WHERE UserId = :UserInfo.getUserId() AND RecordId = :other];
    System.debug(String.valueOf(other).left(3) + ' ' + a.HasReadAccess + ' ' + a.HasEditAccess + ' ' + a.HasDeleteAccess + ' ' + a.HasTransferAccess + ' ' + a.HasAllAccess + ' ' + a.MaxAccessLevel);
}
System.debug('only id ' + [SELECT RecordId FROM UserRecordAccess WHERE UserId = :UserInfo.getUserId() AND RecordId = :accounts[1].Id AND HasEditAccess = TRUE].size());
