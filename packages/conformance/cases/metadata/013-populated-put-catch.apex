Account a = new Account(Name = 'x');
Map<String, Object> m = a.getPopulatedFieldsAsMap();
try {
    m.put('Foo', 1);
    System.debug('put');
} catch (Exception e) {
    System.debug('caught ' + e.getTypeName() + ' ' + e.getMessage());
}
System.debug('after');
