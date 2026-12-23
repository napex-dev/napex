// Which Datetimes keep their milliseconds once stored: the system stamps and a Datetime field.
Datetime stamp = Datetime.newInstance(1600000000123L);
System.debug('memory ' + stamp.millisecond());
Sb_NpspVal__c v = new Sb_NpspVal__c(Name = 'ms', Stamp__c = stamp);
insert v;
System.debug('after insert ' + v.Stamp__c.millisecond() + ' created in memory ' + (v.CreatedDate == null));
Sb_NpspVal__c q = [SELECT Stamp__c, CreatedDate, LastModifiedDate, SystemModstamp FROM Sb_NpspVal__c WHERE Id = :v.Id];
System.debug('field ' + q.Stamp__c.millisecond() + ' == ' + (q.Stamp__c == stamp) + ' ' + q.Stamp__c.getTime());
System.debug('stamps ' + q.CreatedDate.millisecond() + ' ' + q.LastModifiedDate.millisecond() + ' ' + q.SystemModstamp.millisecond());
System.debug('where ' + [SELECT COUNT() FROM Sb_NpspVal__c WHERE Stamp__c = :stamp] + ' ' + [SELECT COUNT() FROM Sb_NpspVal__c WHERE CreatedDate = :q.CreatedDate]);
Account a = new Account(Name = 'ms');
insert a;
Account b = new Account(Name = 'ms2');
insert b;
Integer sum = 0;
for (Account x : [SELECT CreatedDate, LastModifiedDate, SystemModstamp, Owner.CreatedDate FROM Account WHERE Id IN (:a.Id, :b.Id)]) sum += x.CreatedDate.millisecond() + x.LastModifiedDate.millisecond() + x.SystemModstamp.millisecond() + x.Owner.CreatedDate.millisecond();
System.debug('account stamps ' + sum);
System.debug('json ' + JSON.serialize(q.Stamp__c));
System.debug('user ' + [SELECT CreatedDate FROM User WHERE Id = :UserInfo.getUserId()].CreatedDate.millisecond());
