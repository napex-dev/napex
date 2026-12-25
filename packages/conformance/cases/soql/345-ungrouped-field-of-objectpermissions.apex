// an aggregate query of ObjectPermissions with a field not grouped: which refusal comes first.
try {
    Database.query('SELECT SobjectType, COUNT(Id) FROM ObjectPermissions');
    System.debug('no error');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ' / ' + e.getMessage());
}
System.debug('after');
