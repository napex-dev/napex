// A for loop with a record as its variable over expressions that hold a query or its rows.
public class Sb_RecordLoopForms {
  List<Account> rows() { return null; }
  void m1() { for (Account x : Database.query('SELECT Id FROM Account')) {} }
  void m2() { for (Account x : Database.queryWithBinds('SELECT Id FROM Account', new Map<String, Object>(), AccessLevel.USER_MODE)) {} }
  void m3() { for (SObject x : Database.queryWithBinds('SELECT Id FROM Account', new Map<String, Object>(), AccessLevel.USER_MODE)) {} }
  void m4() { for (Account x : Security.stripInaccessible(AccessType.READABLE, rows()).getRecords()) {} }
  void m5() { for (SObject x : Security.stripInaccessible(AccessType.READABLE, rows()).getRecords()) {} }
  void m6(SObjectAccessDecision d) { for (Account x : d.getRecords()) {} }
  void m7(List<Account> p) { for (Account x : (List<SObject>) p) {} }
  void m8(List<SObject> p) { for (Account x : (List<Account>) p) {} }
  void m9(List<Account> p) { for (SObject x : (List<Account>) p) {} }
  void m10(List<SObject> p) { for (Account x : true ? p : p) {} }
  void m11(List<Account> p) { for (Account x : true ? p : p) {} }
  void m12(List<Account> p) { for (Account x : true ? p : null) {} }
  void m13(List<Account> p) { for (Account x : true ? null : p) {} }
  void m14(List<Account> p) { for (Account x : true ? p : new List<Account>()) {} }
  void m15() { for (Account x : true ? [SELECT Id FROM Account] : [SELECT Id FROM Account LIMIT 1]) {} }
  void m16() { for (SObject x : true ? [SELECT Id FROM Account] : [SELECT Id FROM Account LIMIT 1]) {} }
  void m17(List<Account> p) { for (Account x : true ? [SELECT Id FROM Account] : p) {} }
  void m18(List<Account> p) { for (Account x : true ? p : [SELECT Id FROM Account]) {} }
  void m19() { for (Account x : (List<Account>) Database.query('SELECT Id FROM Account')) {} }
  void m20() { for (Account x : (List<Account>) [SELECT Id FROM Account]) {} }
  void m21(Object p) { for (Account x : (List<Account>) p) {} }
  void m22(Object p) { for (Object x : (List<Object>) p) {} }
  void m23(Object p) { for (String x : (List<String>) p) {} }
  void m24(Object p) { for (String x : (Set<String>) p) {} }
  void m25(Object p) { for (Id x : (List<String>) p) {} }
  void m26(Object p) { for (String x : (Set<Id>) p) {} }
  void m27(List<String> p) { for (Id x : true ? p : p) {} }
  void m28() { for (Integer x : Database.query('SELECT Id FROM Account')) {} }
  void m29() { for (Object x : Database.queryWithBinds('SELECT Id FROM Account', new Map<String, Object>(), AccessLevel.USER_MODE)) {} }
  void m30() { for (Account x : true ? Database.query('SELECT Id FROM Account') : Database.query('SELECT Id FROM Account')) {} }
  void m31(Object p) { for (Map<String, Object> x : (List<Map<String, Object>>) p) {} }
  void m32(Object p) { for (Object x : (List<Map<String, Object>>) p) {} }
}
