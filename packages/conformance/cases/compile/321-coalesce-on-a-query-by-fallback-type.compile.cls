// The static type of ?? on a query by the static type of its fallback.
public class Sb_QueryFallbacks {
    static void sobjectFallback(SObject s, Object o, List<SObject> l) {
        Boolean x = [SELECT Name FROM Account] ?? s;
    }
    static void objectFallback(SObject s, Object o, List<SObject> l) {
        Boolean x = [SELECT Name FROM Account] ?? o;
    }
    static void sobjectListFallback(SObject s, Object o, List<SObject> l) {
        Boolean x = [SELECT Name FROM Account] ?? l;
    }
    static void otherList(SObject s, Object o, List<SObject> l) {
        Boolean x = [SELECT Name FROM Account] ?? new List<Contact>();
    }
    static void dynamicOtherRecord(SObject s, Object o, List<SObject> l) {
        Boolean x = Database.query('SELECT Name FROM Account') ?? new Contact();
    }
    static void dynamicSobject(SObject s, Object o, List<SObject> l) {
        Boolean x = Database.query('SELECT Name FROM Account') ?? s;
    }
    static void chainedRecord(SObject s, Object o, List<SObject> l) {
        Boolean x = [SELECT Name FROM Account] ?? [SELECT Name FROM Account] ?? new Account();
    }
}
