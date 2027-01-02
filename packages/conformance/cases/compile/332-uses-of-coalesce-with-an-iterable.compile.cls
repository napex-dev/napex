// What the result of ?? between a query and an Iterable can be used as: its methods, a loop over it and the targets it is assigned to, one use a method (spec #418).
public class Sb_QueryBesideIterable {
    static void accountRightIterator(Iterable<Account> x, String s) {
        Boolean b = ([SELECT Name FROM Account] ?? x).iterator();
    }
    static void accountRightSize(Iterable<Account> x, String s) {
        Integer b = ([SELECT Name FROM Account] ?? x).size();
    }
    static void accountRightLoop(Iterable<Account> x, String s) {
        for (Boolean b : [SELECT Name FROM Account] ?? x) {}
    }
    static void accountRightLoopAccount(Iterable<Account> x, String s) {
        for (Account a : [SELECT Name FROM Account] ?? x) {}
    }
    static void accountRightToList(Iterable<Account> x, String s) {
        List<Account> l = [SELECT Name FROM Account] ?? x;
    }
    static void accountRightToRecord(Iterable<Account> x, String s) {
        Account a = [SELECT Name FROM Account] ?? x;
    }
    static void accountRightToIterable(Iterable<Account> x, String s) {
        Iterable<Account> i = [SELECT Name FROM Account] ?? x;
    }
    static void accountRightToObject(Iterable<Account> x, String s) {
        Object o = [SELECT Name FROM Account] ?? x;
    }
    static void accountLeftIterator(Iterable<Account> x, String s) {
        Boolean b = (x ?? [SELECT Name FROM Account]).iterator();
    }
    static void accountLeftSize(Iterable<Account> x, String s) {
        Integer b = (x ?? [SELECT Name FROM Account]).size();
    }
    static void accountLeftLoop(Iterable<Account> x, String s) {
        for (Boolean b : x ?? [SELECT Name FROM Account]) {}
    }
    static void accountLeftLoopAccount(Iterable<Account> x, String s) {
        for (Account a : x ?? [SELECT Name FROM Account]) {}
    }
    static void accountLeftToList(Iterable<Account> x, String s) {
        List<Account> l = x ?? [SELECT Name FROM Account];
    }
    static void accountLeftToRecord(Iterable<Account> x, String s) {
        Account a = x ?? [SELECT Name FROM Account];
    }
    static void accountLeftToIterable(Iterable<Account> x, String s) {
        Iterable<Account> i = x ?? [SELECT Name FROM Account];
    }
    static void accountLeftToObject(Iterable<Account> x, String s) {
        Object o = x ?? [SELECT Name FROM Account];
    }
    static void sobjectRightIterator(Iterable<SObject> x, String s) {
        Boolean b = ([SELECT Name FROM Account] ?? x).iterator();
    }
    static void sobjectRightSize(Iterable<SObject> x, String s) {
        Integer b = ([SELECT Name FROM Account] ?? x).size();
    }
    static void sobjectRightLoop(Iterable<SObject> x, String s) {
        for (Boolean b : [SELECT Name FROM Account] ?? x) {}
    }
    static void sobjectRightLoopAccount(Iterable<SObject> x, String s) {
        for (Account a : [SELECT Name FROM Account] ?? x) {}
    }
    static void sobjectRightToList(Iterable<SObject> x, String s) {
        List<Account> l = [SELECT Name FROM Account] ?? x;
    }
    static void sobjectRightToRecord(Iterable<SObject> x, String s) {
        Account a = [SELECT Name FROM Account] ?? x;
    }
    static void sobjectRightToIterable(Iterable<SObject> x, String s) {
        Iterable<Account> i = [SELECT Name FROM Account] ?? x;
    }
    static void sobjectRightToObject(Iterable<SObject> x, String s) {
        Object o = [SELECT Name FROM Account] ?? x;
    }
    static void sobjectLeftIterator(Iterable<SObject> x, String s) {
        Boolean b = (x ?? [SELECT Name FROM Account]).iterator();
    }
    static void sobjectLeftSize(Iterable<SObject> x, String s) {
        Integer b = (x ?? [SELECT Name FROM Account]).size();
    }
    static void sobjectLeftLoop(Iterable<SObject> x, String s) {
        for (Boolean b : x ?? [SELECT Name FROM Account]) {}
    }
    static void sobjectLeftLoopAccount(Iterable<SObject> x, String s) {
        for (Account a : x ?? [SELECT Name FROM Account]) {}
    }
    static void sobjectLeftToList(Iterable<SObject> x, String s) {
        List<Account> l = x ?? [SELECT Name FROM Account];
    }
    static void sobjectLeftToRecord(Iterable<SObject> x, String s) {
        Account a = x ?? [SELECT Name FROM Account];
    }
    static void sobjectLeftToIterable(Iterable<SObject> x, String s) {
        Iterable<Account> i = x ?? [SELECT Name FROM Account];
    }
    static void sobjectLeftToObject(Iterable<SObject> x, String s) {
        Object o = x ?? [SELECT Name FROM Account];
    }
    static void sobjectRightDynamicIterator(Iterable<SObject> x, String s) {
        Boolean b = (Database.query(s) ?? x).iterator();
    }
    static void sobjectRightDynamicSize(Iterable<SObject> x, String s) {
        Integer b = (Database.query(s) ?? x).size();
    }
    static void sobjectRightDynamicLoop(Iterable<SObject> x, String s) {
        for (Boolean b : Database.query(s) ?? x) {}
    }
    static void sobjectRightDynamicLoopAccount(Iterable<SObject> x, String s) {
        for (Account a : Database.query(s) ?? x) {}
    }
    static void sobjectRightDynamicToList(Iterable<SObject> x, String s) {
        List<Account> l = Database.query(s) ?? x;
    }
    static void sobjectRightDynamicToRecord(Iterable<SObject> x, String s) {
        Account a = Database.query(s) ?? x;
    }
    static void sobjectRightDynamicToIterable(Iterable<SObject> x, String s) {
        Iterable<Account> i = Database.query(s) ?? x;
    }
    static void sobjectRightDynamicToObject(Iterable<SObject> x, String s) {
        Object o = Database.query(s) ?? x;
    }
    static void sobjectLeftDynamicIterator(Iterable<SObject> x, String s) {
        Boolean b = (x ?? Database.query(s)).iterator();
    }
    static void sobjectLeftDynamicSize(Iterable<SObject> x, String s) {
        Integer b = (x ?? Database.query(s)).size();
    }
    static void sobjectLeftDynamicLoop(Iterable<SObject> x, String s) {
        for (Boolean b : x ?? Database.query(s)) {}
    }
    static void sobjectLeftDynamicLoopAccount(Iterable<SObject> x, String s) {
        for (Account a : x ?? Database.query(s)) {}
    }
    static void sobjectLeftDynamicToList(Iterable<SObject> x, String s) {
        List<Account> l = x ?? Database.query(s);
    }
    static void sobjectLeftDynamicToRecord(Iterable<SObject> x, String s) {
        Account a = x ?? Database.query(s);
    }
    static void sobjectLeftDynamicToIterable(Iterable<SObject> x, String s) {
        Iterable<Account> i = x ?? Database.query(s);
    }
    static void sobjectLeftDynamicToObject(Iterable<SObject> x, String s) {
        Object o = x ?? Database.query(s);
    }
    static void objectRightIterator(Iterable<Object> x, String s) {
        Boolean b = ([SELECT Name FROM Account] ?? x).iterator();
    }
    static void objectRightSize(Iterable<Object> x, String s) {
        Integer b = ([SELECT Name FROM Account] ?? x).size();
    }
    static void objectRightLoop(Iterable<Object> x, String s) {
        for (Boolean b : [SELECT Name FROM Account] ?? x) {}
    }
    static void objectRightLoopAccount(Iterable<Object> x, String s) {
        for (Account a : [SELECT Name FROM Account] ?? x) {}
    }
    static void objectRightToList(Iterable<Object> x, String s) {
        List<Account> l = [SELECT Name FROM Account] ?? x;
    }
    static void objectRightToRecord(Iterable<Object> x, String s) {
        Account a = [SELECT Name FROM Account] ?? x;
    }
    static void objectRightToIterable(Iterable<Object> x, String s) {
        Iterable<Account> i = [SELECT Name FROM Account] ?? x;
    }
    static void objectRightToObject(Iterable<Object> x, String s) {
        Object o = [SELECT Name FROM Account] ?? x;
    }
    static void objectLeftIterator(Iterable<Object> x, String s) {
        Boolean b = (x ?? [SELECT Name FROM Account]).iterator();
    }
    static void objectLeftSize(Iterable<Object> x, String s) {
        Integer b = (x ?? [SELECT Name FROM Account]).size();
    }
    static void objectLeftLoop(Iterable<Object> x, String s) {
        for (Boolean b : x ?? [SELECT Name FROM Account]) {}
    }
    static void objectLeftLoopAccount(Iterable<Object> x, String s) {
        for (Account a : x ?? [SELECT Name FROM Account]) {}
    }
    static void objectLeftToList(Iterable<Object> x, String s) {
        List<Account> l = x ?? [SELECT Name FROM Account];
    }
    static void objectLeftToRecord(Iterable<Object> x, String s) {
        Account a = x ?? [SELECT Name FROM Account];
    }
    static void objectLeftToIterable(Iterable<Object> x, String s) {
        Iterable<Account> i = x ?? [SELECT Name FROM Account];
    }
    static void objectLeftToObject(Iterable<Object> x, String s) {
        Object o = x ?? [SELECT Name FROM Account];
    }
    static void objectRightDynamicIterator(Iterable<Object> x, String s) {
        Boolean b = (Database.query(s) ?? x).iterator();
    }
    static void objectRightDynamicSize(Iterable<Object> x, String s) {
        Integer b = (Database.query(s) ?? x).size();
    }
    static void objectRightDynamicLoop(Iterable<Object> x, String s) {
        for (Boolean b : Database.query(s) ?? x) {}
    }
    static void objectRightDynamicLoopAccount(Iterable<Object> x, String s) {
        for (Account a : Database.query(s) ?? x) {}
    }
    static void objectRightDynamicToList(Iterable<Object> x, String s) {
        List<Account> l = Database.query(s) ?? x;
    }
    static void objectRightDynamicToRecord(Iterable<Object> x, String s) {
        Account a = Database.query(s) ?? x;
    }
    static void objectRightDynamicToIterable(Iterable<Object> x, String s) {
        Iterable<Account> i = Database.query(s) ?? x;
    }
    static void objectRightDynamicToObject(Iterable<Object> x, String s) {
        Object o = Database.query(s) ?? x;
    }
    static void objectLeftDynamicIterator(Iterable<Object> x, String s) {
        Boolean b = (x ?? Database.query(s)).iterator();
    }
    static void objectLeftDynamicSize(Iterable<Object> x, String s) {
        Integer b = (x ?? Database.query(s)).size();
    }
    static void objectLeftDynamicLoop(Iterable<Object> x, String s) {
        for (Boolean b : x ?? Database.query(s)) {}
    }
    static void objectLeftDynamicLoopAccount(Iterable<Object> x, String s) {
        for (Account a : x ?? Database.query(s)) {}
    }
    static void objectLeftDynamicToList(Iterable<Object> x, String s) {
        List<Account> l = x ?? Database.query(s);
    }
    static void objectLeftDynamicToRecord(Iterable<Object> x, String s) {
        Account a = x ?? Database.query(s);
    }
    static void objectLeftDynamicToIterable(Iterable<Object> x, String s) {
        Iterable<Account> i = x ?? Database.query(s);
    }
    static void objectLeftDynamicToObject(Iterable<Object> x, String s) {
        Object o = x ?? Database.query(s);
    }
}
