for (Integer i = 1; i <= 110; i++) {
    System.debug('before ' + i + ' used=' + Limits.getQueries());
    try {
        List<Account> xs = [SELECT Id FROM Account];
    } catch (Exception e) {
        System.debug('caught ' + e.getTypeName() + ' ' + e.getMessage());
    }
}
System.debug('after loop');
