// The heap that values of each kind take: a size within 25% of the one measured is shown as that size.
void near(String what, Integer before, Integer measured) {
    Integer grown = Limits.getHeapSize() - before;
    System.debug(what + ': ' + (Math.abs(grown - measured) * 4 <= measured ? 'about ' + measured : 'is ' + grown + ', not ' + measured));
}
class Node {
    String name;
    Integer place;
    Node next;
}
String hundred = 'abcdefghij'.repeat(10);
Integer h;

h = Limits.getHeapSize();
String text = hundred.repeat(100);
near('a String of 10,000', h, 10000);
h = Limits.getHeapSize();
String accented = 'é'.repeat(1000);
near('a String of 1,000 accented letters', h, 1000);
h = Limits.getHeapSize();
List<String> strings = new List<String>();
for (Integer i = 0; i < 1000; i++) strings.add(hundred + i);
near('a List of 1,000 Strings', h, 106902);
h = Limits.getHeapSize();
List<String> sameStrings = new List<String>(strings);
near('the same Strings in another List', h, 4004);
h = Limits.getHeapSize();
List<Integer> integers = new List<Integer>();
for (Integer i = 0; i < 1000; i++) integers.add(i);
near('a List of 1,000 Integers', h, 12012);
h = Limits.getHeapSize();
List<Decimal> decimals = new List<Decimal>();
for (Integer i = 0; i < 1000; i++) decimals.add(i * 1.5);
near('a List of 1,000 Decimals', h, 32012);
h = Limits.getHeapSize();
List<Datetime> datetimes = new List<Datetime>();
for (Integer i = 0; i < 1000; i++) datetimes.add(Datetime.newInstance(2020, 1, 1, 0, i, 0));
near('a List of 1,000 Datetimes', h, 60012);
h = Limits.getHeapSize();
Set<String> keys = new Set<String>();
for (Integer i = 0; i < 1000; i++) keys.add('key' + i);
near('a Set of 1,000 Strings', h, 9902);
h = Limits.getHeapSize();
Map<String, String> pairs = new Map<String, String>();
for (Integer i = 0; i < 1000; i++) pairs.put('k' + i, hundred + i);
near('a Map of 1,000 pairs of Strings', h, 114792);
h = Limits.getHeapSize();
List<Node> nodes = new List<Node>();
for (Integer i = 0; i < 1000; i++) {
    Node n = new Node();
    n.name = hundred + i;
    n.place = i;
    nodes.add(n);
}
near('1,000 objects of a class', h, 130902);
h = Limits.getHeapSize();
List<Account> accounts = new List<Account>();
for (Integer i = 0; i < 1000; i++) accounts.add(new Account(Name = 'Account ' + i, NumberOfEmployees = i, BillingCity = 'Copenhagen'));
near('1,000 Accounts', h, 76902);
h = Limits.getHeapSize();
Object untyped = JSON.deserializeUntyped(JSON.serialize(accounts));
near('1,000 records of untyped JSON', h, 87940);
h = Limits.getHeapSize();
Blob bytes = Blob.valueOf(text);
System.debug('a Blob of 10,000 bytes takes less than 100: ' + (Limits.getHeapSize() - h < 100));
h = Limits.getHeapSize();
strings = null;
sameStrings.clear();
System.debug('let go: ' + Math.round((h - Limits.getHeapSize()) / 10000.0));
