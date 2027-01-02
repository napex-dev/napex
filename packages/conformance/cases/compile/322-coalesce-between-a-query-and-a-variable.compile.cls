// The static type and validity of ?? between a query and a variable, on either side, one use a method.
public class Sb_QueryAndVariable {
    class Holder {}
    static void take(Account a) {}
    static void accountSetRight(Set<Account> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void accountSetRightDynamic(Set<Account> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void accountMapRight(Map<Id, Account> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void accountMapRightDynamic(Map<Id, Account> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void iterableRight(Iterable<Account> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void iterableRightDynamic(Iterable<Account> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void objectsRight(List<Object> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void objectsRightDynamic(List<Object> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void nestedRight(List<List<Account>> x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void nestedRightDynamic(List<List<Account>> x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void holderRight(Holder x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void holderRightDynamic(Holder x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void idRight(Id x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void idRightDynamic(Id x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void aggregateRight(AggregateResult x) {
        Boolean b = [SELECT Name FROM Account] ?? x;
    }
    static void aggregateRightDynamic(AggregateResult x, String s) {
        Boolean b = Database.query(s) ?? x;
    }
    static void accountLeft(Account x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void accountLeftDynamic(Account x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void contactLeft(Contact x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void contactLeftDynamic(Contact x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void recordLeft(SObject x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void recordLeftDynamic(SObject x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void anythingLeft(Object x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void anythingLeftDynamic(Object x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void accountsLeft(List<Account> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void accountsLeftDynamic(List<Account> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void contactsLeft(List<Contact> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void contactsLeftDynamic(List<Contact> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void recordsLeft(List<SObject> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void recordsLeftDynamic(List<SObject> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void objectListLeft(List<Object> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void objectListLeftDynamic(List<Object> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void setLeftLeft(Set<Account> x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void setLeftLeftDynamic(Set<Account> x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void holderLeftLeft(Holder x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void holderLeftLeftDynamic(Holder x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void textLeft(String x) {
        Boolean b = x ?? [SELECT Name FROM Account];
    }
    static void textLeftDynamic(String x, String s) {
        Boolean b = x ?? Database.query(s);
    }
    static void nullLeft() {
        Boolean b = null ?? [SELECT Name FROM Account];
    }
    static void nullLeftDynamic(String s) {
        Boolean b = null ?? Database.query(s);
    }
    static void heldListToRecord(List<Account> x) {
        Account a = x ?? [SELECT Name FROM Account];
    }
    static void takeList() {
        take([SELECT Name FROM Account] ?? new List<Account>{ new Account() });
    }
    static void takeEmpty() {
        take([SELECT Name FROM Account] ?? new List<Account>());
    }
    static void emptyToRecord() {
        Account a = [SELECT Name FROM Account] ?? new List<Account>();
    }
    static void conditionalToRecord(Boolean c) {
        Account a = (c ? [SELECT Name FROM Account] : null) ?? new Account();
    }
    static void conditionalType(Boolean c) {
        Boolean b = (c ? [SELECT Name FROM Account] : null) ?? new Account();
    }
}
