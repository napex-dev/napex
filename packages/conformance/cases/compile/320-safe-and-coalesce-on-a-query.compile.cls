// The static type and validity of ?. and ?? on a query in brackets and on Database.query, one use a method.
public class Sb_QueryOperators {
    static void nameType() {
        Boolean x = [SELECT Name FROM Account]?.Name;
    }
    static void coalesceRecordType() {
        Boolean x = [SELECT Name FROM Account] ?? new Account();
    }
    static void coalesceListType() {
        Boolean x = [SELECT Name FROM Account] ?? new List<Account>();
    }
    static void coalesceNullType() {
        Boolean x = [SELECT Name FROM Account] ?? null;
    }
    static void coalesceBothType() {
        Boolean x = [SELECT Name FROM Account] ?? [SELECT Name FROM Account];
    }
    static void sizeType() {
        Boolean x = [SELECT Name FROM Account]?.size();
    }
    static void emptyType() {
        Boolean x = [SELECT Name FROM Account]?.isEmpty();
    }
    static void getNameType() {
        Boolean x = [SELECT Name FROM Account]?.get('Name');
    }
    static void getZeroType() {
        Boolean x = [SELECT Name FROM Account]?.get(0);
    }
    static void cloneType() {
        Boolean x = [SELECT Name FROM Account]?.clone();
    }
    static void objectType() {
        Boolean x = [SELECT Name FROM Account]?.getSObjectType();
    }
    static void recordLeftType() {
        Boolean x = new Account() ?? [SELECT Name FROM Account];
    }
    static void listLeftType() {
        Boolean x = new List<Account>() ?? [SELECT Name FROM Account];
    }
    static void countType() {
        Boolean x = [SELECT COUNT() FROM Account] ?? 0;
    }
    static void parenType() {
        Boolean x = ([SELECT Name FROM Account])?.Name;
    }
    static void dynNameType() {
        Boolean x = Database.query('SELECT Name FROM Account')?.Name;
    }
    static void dynGetType() {
        Boolean x = Database.query('SELECT Name FROM Account')?.get('Name');
    }
    static void dynSizeType() {
        Boolean x = Database.query('SELECT Name FROM Account')?.size();
    }
    static void dynGetZeroType() {
        Boolean x = Database.query('SELECT Name FROM Account')?.get(0);
    }
    static void dynRecordType() {
        Boolean x = Database.query('SELECT Name FROM Account') ?? new Account();
    }
    static void dynListType() {
        Boolean x = Database.query('SELECT Name FROM Account') ?? new List<Account>();
    }
    static void dynNullType() {
        Boolean x = Database.query('SELECT Name FROM Account') ?? null;
    }
    static void recordToRecord() {
        Account a = [SELECT Name FROM Account] ?? new Account();
    }
    static void listToList() {
        List<Account> a = [SELECT Name FROM Account] ?? new List<Account>();
    }
    static void listToRecord() {
        Account a = [SELECT Name FROM Account] ?? new List<Account>();
    }
    static void recordToList() {
        List<Account> a = [SELECT Name FROM Account] ?? new Account();
    }
    static void otherRecord() {
        SObject a = [SELECT Name FROM Account] ?? new Contact();
    }
    static void textFallback() {
        Object a = [SELECT Name FROM Account] ?? 'x';
    }
    static void coalescedField() {
        String a = ([SELECT Name FROM Account] ?? new Account()).Name;
    }
    static void loop() {
        for (Account a : [SELECT Name FROM Account] ?? new List<Account>()) {}
    }
    static void numberField() {
        Integer a = [SELECT Name FROM Account]?.Name;
    }
    static void dynRecord() {
        Account a = Database.query('SELECT Name FROM Account') ?? new Account();
    }
    static void dynList() {
        List<SObject> a = Database.query('SELECT Name FROM Account') ?? new List<Account>();
    }
    static void dynListToRecord() {
        Account a = Database.query('SELECT Name FROM Account') ?? new List<Account>();
    }
    static void dynName() {
        Object a = Database.query('SELECT Name FROM Account')?.Name;
    }
    static void dynGet() {
        Object a = Database.query('SELECT Name FROM Account')?.get('Name');
    }
    static void dynSize() {
        Integer a = Database.query('SELECT Name FROM Account')?.size();
    }
    static void dynClone() {
        Object a = Database.query('SELECT Name FROM Account')?.clone();
    }
}
