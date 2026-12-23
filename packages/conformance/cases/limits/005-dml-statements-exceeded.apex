for (Integer i = 1; i <= 160; i++) {
    System.debug('before ' + i + ' used=' + Limits.getDmlStatements());
    try {
        insert new Account(Name = 'n' + i);
    } catch (Exception e) {
        System.debug('caught ' + e.getTypeName() + ' ' + e.getMessage());
    }
}
System.debug('after loop');
