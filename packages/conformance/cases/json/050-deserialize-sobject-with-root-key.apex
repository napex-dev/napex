// JSON.deserialize into an SObject type when the object is wrapped in a key named for the type (dlrs builds CronTrigger rows this way), and the lenient spellings next to it.
CronTrigger ct = (CronTrigger) JSON.deserialize('{ "CronTrigger" : { "id": "08e7A00000SlgHHQAZ", "TimesTriggered" : 0, "State":"WAITING", "NextFireTime": "2030-10-30T15:27:02.000Z", "CronExpression": "0 3 2 * * ?", "CronJobDetail" : {"Id":"08a7A00000SlsJYQAZ","Name":"rollup_test10 (m007A0000000Ua6)"} } }', CronTrigger.class);
System.debug('wrapped id ' + ct.Id);
System.debug('wrapped state ' + ct.State);
System.debug('wrapped times ' + ct.TimesTriggered);
System.debug('wrapped expression ' + ct.CronExpression);
System.debug('wrapped next ' + (ct.NextFireTime == null ? 'null' : ct.NextFireTime.formatGmt('yyyy-MM-dd HH:mm:ss')));
System.debug('wrapped detail ' + (ct.CronJobDetail == null ? 'null' : ct.CronJobDetail.Name));

CronTrigger plain = (CronTrigger) JSON.deserialize('{ "id": "08e7A00000SlgHHQAZ", "State":"WAITING", "CronJobDetail" : {"Id":"08a7A00000SlsJYQAZ","Name":"plain"} }', CronTrigger.class);
System.debug('plain id ' + plain.Id);
System.debug('plain state ' + plain.State);
System.debug('plain detail ' + (plain.CronJobDetail == null ? 'null' : plain.CronJobDetail.Name));

Sb_Parent__c wrapped = (Sb_Parent__c) JSON.deserialize('{"Sb_Parent__c": {"Name": "w", "Ext__c": "e"}}', Sb_Parent__c.class);
System.debug('custom wrapped name ' + wrapped.Name + ' ext ' + wrapped.Ext__c);

Account other = (Account) JSON.deserialize('{"Contact": {"Name": "x"}}', Account.class);
System.debug('other key name ' + other.Name);

Account lower = (Account) JSON.deserialize('{"account": {"Name": "lc"}}', Account.class);
System.debug('lowercase key name ' + lower.Name);

Account both = (Account) JSON.deserialize('{"Name": "top", "Account": {"Name": "inner"}}', Account.class);
System.debug('both name ' + both.Name);
