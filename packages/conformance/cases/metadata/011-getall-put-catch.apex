Map<String, Sb_Setting__mdt> m = Sb_Setting__mdt.getAll();
try {
    m.put('Extra', new Sb_Setting__mdt());
    System.debug('put');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ' ' + e.getMessage());
} finally {
    System.debug('finally one');
}
try {
    m.remove('Alpha');
    System.debug('removed');
} catch (System.FinalException e) {
    System.debug('final ' + e.getMessage());
}
try {
    m.clear();
    System.debug('cleared');
} catch (System.FinalException e) {
    System.debug('final ' + e.getMessage());
}
System.debug('after');
