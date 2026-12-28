// arrays of arrays and scalar elements: say what the case shows, then show each value with System.debug, one per line.
Object nested = new List<List<String>>();
System.debug('N Blob ' + (nested instanceof List<Blob>));
System.debug('N Boolean ' + (nested instanceof List<Boolean>));
System.debug('N Date ' + (nested instanceof List<Date>));
System.debug('N Datetime ' + (nested instanceof List<Datetime>));
System.debug('N Decimal ' + (nested instanceof List<Decimal>));
System.debug('N Double ' + (nested instanceof List<Double>));
System.debug('N Id ' + (nested instanceof List<Id>));
System.debug('N Integer ' + (nested instanceof List<Integer>));
System.debug('N Long ' + (nested instanceof List<Long>));
System.debug('N String ' + (nested instanceof List<String>));
System.debug('N Time ' + (nested instanceof List<Time>));
System.debug('N SObject ' + (nested instanceof List<SObject>));
System.debug('N Account ' + (nested instanceof List<Account>));
List<Object> flats = new List<Object>{ new List<Blob>(), new List<Boolean>(), new List<Date>(), new List<Datetime>(), new List<Decimal>(), new List<Double>(), new List<Id>(), new List<Integer>(), new List<Long>(), new List<String>(), new List<Time>(), new List<SObject>(), new List<Account>() };
for (Object f : flats) {
    System.debug('F ' + (f instanceof List<List<String>>));
}
System.debug('D ' + (nested instanceof List<Object>));
Object nd = new List<List<Decimal>>();
System.debug('X ' + (nd instanceof List<List<Integer>>));
System.debug('X ' + (nd instanceof List<Decimal>));
try { List<Date> d = (List<Date>) nested; System.debug('cast ok'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
