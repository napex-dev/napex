// new Map<String, X>(List<X>): is the key the record's Id as a String (15 or 18 characters), and how does it look up.
Account a1 = new Account(Name = 'Msk One');
Account a2 = new Account(Name = 'Msk Two');
insert new List<Account>{ a1, a2 };
try {
    Map<String, SObject> m = new Map<String, SObject>(new List<SObject>{ a1, a2 });
    System.debug('size ' + m.size());
    String k = new List<String>(m.keySet())[0];
    System.debug('key length ' + k.length());
    System.debug('get by 18 ' + m.get(String.valueOf(a1.Id))?.get('Name'));
    System.debug('get by 15 ' + m.get(String.valueOf(a1.Id).left(15))?.get('Name'));
    System.debug('containsKey 18 ' + m.containsKey(String.valueOf(a2.Id)) + ' 15 ' + m.containsKey(String.valueOf(a2.Id).left(15)));
    System.debug('keys contain id ' + m.keySet().contains(String.valueOf(a1.Id)));
    System.debug('values ' + m.values().size());
} catch (Exception e) { System.debug('Map<String,SObject>: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Map<String, SObject> m = new Map<String, SObject>(new List<Account>{ a1, a2 });
    System.debug('widened size ' + m.size());
} catch (Exception e) { System.debug('Map<String,SObject>(List<Account>): ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Map<String, SObject> m = new Map<String, SObject>(new List<SObject>());
    System.debug('empty size ' + m.size());
    List<SObject> none = null;
    new Map<String, SObject>(none);
} catch (Exception e) { System.debug('null list: ' + e.getTypeName() + ': ' + e.getMessage()); }
delete new List<Account>{ a1, a2 };
