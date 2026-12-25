// an aggregate query of EventBusSubscriber with a field not grouped: which refusal comes first.
try {
    Database.query('SELECT Name, COUNT(Id) FROM EventBusSubscriber');
    System.debug('no error');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ' / ' + e.getMessage());
}
System.debug('after');
