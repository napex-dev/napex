// The heap that values of the platform's classes take: a size within 25% of the one measured is shown as that size.
void near(String what, Integer before, Integer measured) {
    Integer grown = Limits.getHeapSize() - before;
    System.debug(what + ': ' + (Math.abs(grown - measured) * 4 <= measured ? 'about ' + measured : 'is ' + grown + ', not ' + measured));
}
enum Color { RED, GREEN }
String thousand = 'abcdefghij'.repeat(100);
Integer h;

h = Limits.getHeapSize();
List<Color> colors = new List<Color>();
for (Integer i = 0; i < 1000; i++) colors.add(Color.GREEN);
near('1,000 enum constants', h, 4004);
h = Limits.getHeapSize();
List<SObjectType> types = new List<SObjectType>();
for (Integer i = 0; i < 1000; i++) types.add(Account.SObjectType);
near('1,000 SObjectTypes', h, 4004);
h = Limits.getHeapSize();
List<SObjectField> fields = new List<SObjectField>();
for (Integer i = 0; i < 1000; i++) fields.add(Account.Name);
near('1,000 SObjectFields', h, 4004);
h = Limits.getHeapSize();
List<Exception> exceptions = new List<Exception>();
for (Integer i = 0; i < 10; i++) exceptions.add(new IllegalArgumentException(thousand + i));
near('10 exceptions with a message of 1,000', h, 13494);
h = Limits.getHeapSize();
HttpResponse response = new HttpResponse();
response.setBody(thousand.repeat(10));
near('a response with a body of 10,000', h, 10000);
h = Limits.getHeapSize();
Messaging.SingleEmailMessage email = new Messaging.SingleEmailMessage();
email.setPlainTextBody(thousand.repeat(10) + 'x');
near('an email with a body of 10,000', h, 10028);
h = Limits.getHeapSize();
List<Object> boxed = new List<Object>();
for (Integer i = 0; i < 1000; i++) boxed.add(i * 1.5);
near('a List<Object> of 1,000 Decimals', h, 72004);
h = Limits.getHeapSize();
if (h > 0) {
    String own = thousand.repeat(20);
}
near('a variable of a block that has ended', h, 20000);

List<Account> accounts = new List<Account>();
for (Integer i = 0; i < 100; i++) accounts.add(new Account(Name = 'Heap ' + 'abcdefghij'.repeat(10) + i));
insert accounts;
h = Limits.getHeapSize();
List<Account> queried = [SELECT Id, Name FROM Account WHERE Id IN :accounts];
near('100 queried records', h, 14290);
delete accounts;
