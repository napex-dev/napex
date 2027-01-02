// A for loop with a list as its variable over expressions that hold a query or its rows.
public class Sb_ListLoopForms {
  Account held;
  List<Account> rows() { return null; }
  void m1() { for (List<Account> x : Database.query('SELECT Id FROM Account')) {} }
  void m2() { for (Account[] x : Database.query('SELECT Id FROM Account')) {} }
  void m3() { for (List<SObject> x : Database.query('SELECT Id FROM Account')) {} }
  void m4() { for (List<Account> x : Database.queryWithBinds('SELECT Id FROM Account', new Map<String, Object>(), AccessLevel.USER_MODE)) {} }
  void m5() { for (List<Account> x : Database.query('SELECT Id FROM Account', AccessLevel.USER_MODE)) {} }
  void m6() { for (List<Account> x : ([SELECT Id FROM Account])) {} }
  void m7() { for (List<Account> x : (Database.query('SELECT Id FROM Account'))) {} }
  void m8() { for (List<Account> x : (List<Account>) Database.query('SELECT Id FROM Account')) {} }
  void m9() { for (List<Account> x : (List<Account>) [SELECT Id FROM Account]) {} }
  void m10() { for (List<Account> x : true ? [SELECT Id FROM Account] : [SELECT Id FROM Account LIMIT 1]) {} }
  void m11(List<Account> p) { for (List<Account> x : p) {} }
  void m12(List<SObject> p) { for (List<SObject> x : p) {} }
  void m13() { for (List<Account> x : rows()) {} }
  void m14(Account p) { for (List<Contact> x : p.Contacts) {} }
  void m15(Account p) { for (List<SObject> x : p.getSObjects('Contacts')) {} }
  void m16(Account p) { for (List<Contact> x : p.getSObjects('Contacts')) {} }
  void m17() { for (Set<Account> x : Database.query('SELECT Id FROM Account')) {} }
  void m18() { for (Iterable<Account> x : Database.query('SELECT Id FROM Account')) {} }
  void m19() { for (List<Object> x : Database.query('SELECT Id FROM Account')) {} }
  void m20() { for (Object x : Database.query('SELECT Id FROM Account')) {} }
  void m21() { for (List<String> x : Database.query('SELECT Id FROM Account')) {} }
  void m22() { for (String x : Database.query('SELECT Id FROM Account')) {} }
  void m23() { for (List<List<Account>> x : Database.query('SELECT Id FROM Account')) {} }
  void m24() { for (Iterable<Account> x : [SELECT Id FROM Account]) {} }
  void m25() { for (List<Object> x : [SELECT Id FROM Account]) {} }
  void m26() { for (Object x : [SELECT Id FROM Account]) {} }
  void m27() { for (Set<Account> x : [SELECT Id FROM Account]) {} }
  void m28() { for (List<Account> x : System.Database.query('SELECT Id FROM Account')) {} }
  void m29() { for (List<Account> x : Security.stripInaccessible(AccessType.READABLE, rows()).getRecords()) {} }
  void m30() { for (List<AggregateResult> x : Database.query('SELECT COUNT(Id) FROM Account')) {} }
  void m31() { for (Account x : ([SELECT Id FROM Account])) {} }
  void m32() { for (List<Account> x : new List<Account>()) {} }
}
