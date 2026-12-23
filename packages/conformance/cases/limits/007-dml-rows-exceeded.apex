List<Account> rows = new List<Account>();
for (Integer i = 0; i < 10000; i++) rows.add(new Account(Name = 'r' + i));
insert rows;
System.debug('inserted ' + Limits.getDmlRows() + ' of ' + Limits.getLimitDmlRows());
try {
    insert new Account(Name = 'one more');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ' ' + e.getMessage());
}
System.debug('after');
