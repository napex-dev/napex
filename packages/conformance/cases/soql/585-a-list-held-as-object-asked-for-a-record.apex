// A list held as an Object, asked whether it is a record or an Iterable and cast to one: found beside ?? and not owed to it (spec #418).
Object accounts = new List<Account>{ new Account(Name = 'a') };
Object none = new List<Account>();
for (Object o : new List<Object>{ accounts, none }) {
    try { System.debug('instanceof SObject ' + (o instanceof SObject)); } catch (Exception e) { System.debug('instanceof SObject ! ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('instanceof Iterable<Account> ' + (o instanceof Iterable<Account>)); } catch (Exception e) { System.debug('instanceof Iterable<Account> ! ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('instanceof Iterable<SObject> ' + (o instanceof Iterable<SObject>)); } catch (Exception e) { System.debug('instanceof Iterable<SObject> ! ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('cast Iterable<SObject> ' + ((Iterable<SObject>) o).iterator().hasNext()); } catch (Exception e) { System.debug('cast Iterable<SObject> ! ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('cast SObject ' + (SObject) o); } catch (Exception e) { System.debug('cast SObject ! ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('ternary ' + (o instanceof SObject ? (String) ((SObject) o).get('Name') : 'not a record')); } catch (Exception e) { System.debug('ternary ! ' + e.getTypeName() + ': ' + e.getMessage()); }
}
