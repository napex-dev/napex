public class Cmp_DeepCloneOfNoRecords {
  void m0(List<String> v) { v.deepClone(); }
  void m1(Map<String, String> v) { v.deepClone(); }
  void m2(List<String> v) { v.deepClone(true); }
  void m3(List<String> v) { v.deepClone(true, true, true); }
  void m4(List<Integer> v) { v.deepClone(); }
  void m5(List<Object> v) { v.deepClone(); }
  void m6(List<List<Account>> v) { v.deepClone(); }
  void m7(Map<Id, String> v) { v.deepClone(); }
  void m8(Map<String, Object> v) { v.deepClone(); }
  void m9(List<Account> v) { v.deepClone(); }
  void m10(List<Account> v) { v.deepClone(true, true, true); }
  void m11(List<SObject> v) { v.deepClone(); }
  void m12(List<AggregateResult> v) { v.deepClone(); }
  void m13(Map<Id, Account> v) { v.deepClone(); }
  void m14(Map<String, SObject> v) { v.deepClone(true); }
  void m15(List<Account> v) { v.deepClone(true, true); }
  void m16(List<String> v, String p) { v.deepClone(p); }
  void m17(List<String> v, Integer p) { v.deepClone(p); }
  void m18(List<String> v) { v.deepClone(true, true, true, true); }
  void m19(Map<String, String> v) { v.deepClone(true); }
}
