Map<String, Sb_Setting__mdt> m = Sb_Setting__mdt.getAll();
try {
    m.put('Extra', new Sb_Setting__mdt());
} finally {
    System.debug('finally ran');
}
System.debug('after');
