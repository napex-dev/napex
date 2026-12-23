Date today = Date.today();
insert new List<Task>{
    new Task(Subject = 'yesterday', ActivityDate = today.addDays(-1)),
    new Task(Subject = 'today', ActivityDate = today),
    new Task(Subject = 'tomorrow', ActivityDate = today.addDays(1))
};
System.debug('= ' + [SELECT COUNT() FROM Task WHERE ActivityDate = TODAY]);
System.debug('!= ' + [SELECT COUNT() FROM Task WHERE ActivityDate != TODAY]);
System.debug('< ' + [SELECT COUNT() FROM Task WHERE ActivityDate < TODAY]);
System.debug('<= ' + [SELECT COUNT() FROM Task WHERE ActivityDate <= TODAY]);
System.debug('> ' + [SELECT COUNT() FROM Task WHERE ActivityDate > TODAY]);
System.debug('>= ' + [SELECT COUNT() FROM Task WHERE ActivityDate >= TODAY]);
System.debug('subject ' + [SELECT Subject FROM Task WHERE ActivityDate = TODAY].Subject);
insert new Account(Name = 'Today Literal');
System.debug('created = ' + [SELECT COUNT() FROM Account WHERE CreatedDate = TODAY AND Name = 'Today Literal']);
System.debug('created > ' + [SELECT COUNT() FROM Account WHERE CreatedDate > TODAY AND Name = 'Today Literal']);
System.debug('created >= ' + [SELECT COUNT() FROM Account WHERE CreatedDate >= TODAY AND Name = 'Today Literal']);
System.debug('created < ' + [SELECT COUNT() FROM Account WHERE CreatedDate < TODAY AND Name = 'Today Literal']);
System.debug('created != ' + [SELECT COUNT() FROM Account WHERE CreatedDate != TODAY AND Name = 'Today Literal']);
