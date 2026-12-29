public class Cmp_CacheListsRemoved {
  void m0(List<String> p) { Cache.Org.get(p); }
  void m1(List<String> p) { Cache.Org.contains(p); }
  void m2(List<String> p) { Cache.Org.remove(p); }
  void m3(String p) { Cache.Org.get(p); }
  void m4(String p) { Cache.Org.contains(p); }
  void m5(String p) { Cache.Org.remove(p); }
  void m6(Set<String> p) { Cache.Org.get(p); }
  void m7(Set<String> p) { Cache.Org.contains(p); }
  void m8(Set<String> p) { Cache.Org.remove(p); }
  void m9(List<String> p) { Cache.Session.get(p); }
  void m10(List<String> p) { Cache.Session.contains(p); }
  void m11(List<String> p) { Cache.Session.remove(p); }
  void m12(Cache.OrgPartition v, List<String> p) { v.get(p); v.contains(p); v.remove(p); }
  void m13(Cache.SessionPartition v, List<String> p) { v.get(p); v.contains(p); v.remove(p); }
  void m14(Cache.Partition v, List<String> p) { v.get(p); v.contains(p); v.remove(p); }
  void m15(Set<Id> p) { Cache.Org.get(p); }
  void m16() { Cache.Org.get(null); }
}
// next class
// apiVersion: 54.0
public class Cmp_CacheListsAt54 {
  void m0(List<String> p) { Cache.Org.get(p); }
  void m1(List<String> p) { Cache.Org.contains(p); }
  void m2(List<String> p) { Cache.Org.remove(p); }
  void m3(List<String> p) { Map<String, Object> got = Cache.Org.get(p); }
  void m4(List<String> p) { Map<String, Boolean> has = Cache.Org.contains(p); }
  void m5(List<String> p) { Map<String, Boolean> gone = Cache.Org.remove(p); }
  void m6(Set<String> p) { Cache.Org.remove(p); }
  void m7(List<String> p) { Cache.Session.get(p); }
}
// next class
// apiVersion: 55.0
public class Cmp_CacheListsAt55 {
  void m0(List<String> p) { Cache.Org.get(p); }
}
