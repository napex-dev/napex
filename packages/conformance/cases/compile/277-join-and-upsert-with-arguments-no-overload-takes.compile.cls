public class Cmp_JoinAndUpsertNarrowed {
  void m0() { String.join('a', ','); }
  void m1(Object p) { String.join(p, ','); }
  void m2(Integer p) { String.join(p, ','); }
  void m3(List<String> p) { String.join(p, ','); }
  void m4(Set<Id> p) { String.join(p, ','); }
  void m5(List<Object> p) { String.join(p, ','); }
  void m6(Iterable<Integer> p) { String.join(p, ','); }
  void m7() { String.join(null, ','); }
  void m8(Account record) { Database.upsert(record, new Database.DMLOptions()); }
  void m9(SObject record, Database.DMLOptions options) { System.Database.upsert(record, options); }
  void m10(List<SObject> records, Database.DMLOptions options) { Database.upsert(records, options); }
  void m11(Account record) { Database.upsert(record); }
  void m12(Account record) { Database.upsert(record, false); }
  void m13(Database.DMLOptions options) { Database.upsert(null, options); }
  void m14(Account record, Database.DMLOptions options) { Database.insert(record, options); Database.update(record, options); }
  void m15(Account record, Database.DMLOptions options, AccessLevel level) { Database.upsert(record, options, level); }
  void m16(Map<String, String> p) { String.join(p, ','); }
}
