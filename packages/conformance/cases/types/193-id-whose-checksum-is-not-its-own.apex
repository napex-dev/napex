// An 18-character Id written with a suffix that is no checksum of its first 15, as made-up Ids in test data are: JSON gives it to a record, then a map keyed by it, Id.valueOf and assignment.
String made = '00000000000000A001';
try {
    Account acc = (Account) JSON.deserialize('{"Id":"' + made + '"}', Account.class);
    System.debug('json ' + acc.Id);
    String text = acc.Id;
    Map<Id, String> m = new Map<Id, String>();
    m.put(acc.Id, 'found');
    System.debug('map ' + m.get(acc.Id) + ' ' + m.get(text));
    try {
        System.debug('valueOf ' + Id.valueOf(text) + ' ' + m.get(Id.valueOf(text)));
    } catch (Exception e) {
        System.debug('valueOf ' + e.getTypeName() + ': ' + e.getMessage());
    }
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
for (String s : new List<String>{ made, '00000000000000AAAQ', '00000000000000Aaaq', '001000000000001AAB', '001000000000001aaa' }) {
    try {
        Id a = s;
        System.debug('assign ' + s + ' ' + a);
    } catch (Exception e) {
        System.debug('assign ' + s + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        System.debug('valueOf ' + s + ' ' + Id.valueOf(s));
    } catch (Exception e) {
        System.debug('valueOf ' + s + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
