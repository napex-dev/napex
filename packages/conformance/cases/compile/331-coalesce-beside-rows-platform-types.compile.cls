// The static type and validity of ?? between a query and an iterable, an iterator or another platform type, on either side, one use a method (spec #418).
public class Sb_QueryBesidePlatform {
    static void accountsRight(Iterable<Account> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void accountsLeft(Iterable<Account> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void accountsRightDynamic(Iterable<Account> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void accountsLeftDynamic(Iterable<Account> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void sobjectsRight(Iterable<SObject> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void sobjectsLeft(Iterable<SObject> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void sobjectsRightDynamic(Iterable<SObject> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void sobjectsLeftDynamic(Iterable<SObject> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void objectsRight(Iterable<Object> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void objectsLeft(Iterable<Object> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void objectsRightDynamic(Iterable<Object> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void objectsLeftDynamic(Iterable<Object> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void contactsRight(Iterable<Contact> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void contactsLeft(Iterable<Contact> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void contactsRightDynamic(Iterable<Contact> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void contactsLeftDynamic(Iterable<Contact> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void stringsRight(Iterable<String> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void stringsLeft(Iterable<String> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void stringsRightDynamic(Iterable<String> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void stringsLeftDynamic(Iterable<String> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void accountIteratorRight(Iterator<Account> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void accountIteratorLeft(Iterator<Account> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void accountIteratorRightDynamic(Iterator<Account> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void accountIteratorLeftDynamic(Iterator<Account> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void sobjectIteratorRight(Iterator<SObject> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void sobjectIteratorLeft(Iterator<SObject> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void sobjectIteratorRightDynamic(Iterator<SObject> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void sobjectIteratorLeftDynamic(Iterator<SObject> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void httpRight(Http x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void httpLeft(Http x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void httpRightDynamic(Http x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void httpLeftDynamic(Http x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void locatorRight(Database.QueryLocator x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void locatorLeft(Database.QueryLocator x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void locatorRightDynamic(Database.QueryLocator x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void locatorLeftDynamic(Database.QueryLocator x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void batchableRight(Database.Batchable<SObject> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void batchableLeft(Database.Batchable<SObject> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void batchableRightDynamic(Database.Batchable<SObject> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void batchableLeftDynamic(Database.Batchable<SObject> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void requestRight(HttpRequest x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void requestLeft(HttpRequest x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void requestRightDynamic(HttpRequest x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void requestLeftDynamic(HttpRequest x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void saveResultRight(Database.SaveResult x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void saveResultLeft(Database.SaveResult x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void saveResultRightDynamic(Database.SaveResult x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void saveResultLeftDynamic(Database.SaveResult x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void callableRight(Callable x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void callableLeft(Callable x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void callableRightDynamic(Callable x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void callableLeftDynamic(Callable x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void comparableRight(Comparable x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void comparableLeft(Comparable x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void comparableRightDynamic(Comparable x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void comparableLeftDynamic(Comparable x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void levelRight(LoggingLevel x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void levelLeft(LoggingLevel x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void levelRightDynamic(LoggingLevel x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void levelLeftDynamic(LoggingLevel x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void typeRight(Type x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void typeLeft(Type x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void typeRightDynamic(Type x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void typeLeftDynamic(Type x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void nestedRight(List<List<Account>> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void nestedLeft(List<List<Account>> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void nestedRightDynamic(List<List<Account>> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void nestedLeftDynamic(List<List<Account>> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void savepointRight(Savepoint x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void savepointLeft(Savepoint x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void savepointRightDynamic(Savepoint x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void savepointLeftDynamic(Savepoint x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void sobjectTypeRight(Schema.SObjectType x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void sobjectTypeLeft(Schema.SObjectType x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void sobjectTypeRightDynamic(Schema.SObjectType x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void sobjectTypeLeftDynamic(Schema.SObjectType x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void exceptionRight(Exception x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void exceptionLeft(Exception x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void exceptionRightDynamic(Exception x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void exceptionLeftDynamic(Exception x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void queueContextRight(QueueableContext x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void queueContextLeft(QueueableContext x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void queueContextRightDynamic(QueueableContext x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void queueContextLeftDynamic(QueueableContext x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void newHttpRight() {
        Boolean b = [SELECT Name FROM Account] ?? new Http();
    }
    static void newHttpLeft() {
        Boolean b = new Http() ?? [SELECT Name FROM Account];
    }
    static void newHttpRightDynamic(String s) {
        Boolean b = Database.query(s) ?? new Http();
    }
    static void newHttpLeftDynamic(String s) {
        Boolean b = new Http() ?? Database.query(s);
    }
    static void enumValueRight() {
        Boolean b = [SELECT Name FROM Account] ?? LoggingLevel.DEBUG;
    }
    static void enumValueLeft() {
        Boolean b = LoggingLevel.DEBUG ?? [SELECT Name FROM Account];
    }
    static void enumValueRightDynamic(String s) {
        Boolean b = Database.query(s) ?? LoggingLevel.DEBUG;
    }
    static void enumValueLeftDynamic(String s) {
        Boolean b = LoggingLevel.DEBUG ?? Database.query(s);
    }
    static void typeLiteralRight() {
        Boolean b = [SELECT Name FROM Account] ?? Account.class;
    }
    static void typeLiteralLeft() {
        Boolean b = Account.class ?? [SELECT Name FROM Account];
    }
    static void typeLiteralRightDynamic(String s) {
        Boolean b = Database.query(s) ?? Account.class;
    }
    static void typeLiteralLeftDynamic(String s) {
        Boolean b = Account.class ?? Database.query(s);
    }
    static void locatorCallRight() {
        Boolean b = [SELECT Name FROM Account] ?? Database.getQueryLocator('SELECT Id FROM Account');
    }
    static void locatorCallLeft() {
        Boolean b = Database.getQueryLocator('SELECT Id FROM Account') ?? [SELECT Name FROM Account];
    }
    static void locatorCallRightDynamic(String s) {
        Boolean b = Database.query(s) ?? Database.getQueryLocator('SELECT Id FROM Account');
    }
    static void locatorCallLeftDynamic(String s) {
        Boolean b = Database.getQueryLocator('SELECT Id FROM Account') ?? Database.query(s);
    }
}
