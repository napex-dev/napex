List<Account> rows = new List<Account>();
for (Integer i = 0; i < 10001; i++) rows.add(new Account(Name = 'r' + i));
System.debug('before used=' + Limits.getDmlRows());
try {
    insert rows;
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ' ' + e.getMessage());
}
System.debug('after used=' + Limits.getDmlRows() + ' statements=' + Limits.getDmlStatements());
