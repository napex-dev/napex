// Assignments again over types the rules were not shaped on: record fields, child relationships, exceptions and interfaces.
// helper
public virtual class Sb_Q {}
// next class
// helper
public virtual class Sb_R extends Sb_Q implements Sb_J {}
// next class
// helper
public class Sb_R2 extends Sb_R {}
// next class
// helper
public interface Sb_J {}
// next class
// helper
public abstract class Sb_V {}
// next class
// helper
public enum Sb_F { C, D }
// next class
// helper
public class Sb_XException extends Exception {}
// next class
// helper
public class Sb_W {}
// next class
// helper
public class Sb_K {
  public Double f0;
  public static Double g0() { return null; }
  public static void t0(Double x) {}
  public Time f1;
  public static Time g1() { return null; }
  public static void t1(Time x) {}
  public Contact f2;
  public static Contact g2() { return null; }
  public static void t2(Contact x) {}
  public List<SObject> f3;
  public static List<SObject> g3() { return null; }
  public static void t3(List<SObject> x) {}
  public List<Object> f4;
  public static List<Object> g4() { return null; }
  public static void t4(List<Object> x) {}
  public List<Id> f5;
  public static List<Id> g5() { return null; }
  public static void t5(List<Id> x) {}
  public Set<Id> f6;
  public static Set<Id> g6() { return null; }
  public static void t6(Set<Id> x) {}
  public Set<String> f7;
  public static Set<String> g7() { return null; }
  public static void t7(Set<String> x) {}
  public Map<Id,Account> f8;
  public static Map<Id,Account> g8() { return null; }
  public static void t8(Map<Id,Account> x) {}
  public Map<String,Object> f9;
  public static Map<String,Object> g9() { return null; }
  public static void t9(Map<String,Object> x) {}
  public List<List<String>> f10;
  public static List<List<String>> g10() { return null; }
  public static void t10(List<List<String>> x) {}
  public List<Integer> f11;
  public static List<Integer> g11() { return null; }
  public static void t11(List<Integer> x) {}
  public List<Long> f12;
  public static List<Long> g12() { return null; }
  public static void t12(List<Long> x) {}
  public Iterable<String> f13;
  public static Iterable<String> g13() { return null; }
  public static void t13(Iterable<String> x) {}
  public Schema.SObjectType f14;
  public static Schema.SObjectType g14() { return null; }
  public static void t14(Schema.SObjectType x) {}
  public Schema.SObjectField f15;
  public static Schema.SObjectField g15() { return null; }
  public static void t15(Schema.SObjectField x) {}
  public Type f16;
  public static Type g16() { return null; }
  public static void t16(Type x) {}
  public DmlException f17;
  public static DmlException g17() { return null; }
  public static void t17(DmlException x) {}
  public Sb_XException f18;
  public static Sb_XException g18() { return null; }
  public static void t18(Sb_XException x) {}
  public Sb_Q f19;
  public static Sb_Q g19() { return null; }
  public static void t19(Sb_Q x) {}
  public Sb_R f20;
  public static Sb_R g20() { return null; }
  public static void t20(Sb_R x) {}
  public Sb_R2 f21;
  public static Sb_R2 g21() { return null; }
  public static void t21(Sb_R2 x) {}
  public Sb_J f22;
  public static Sb_J g22() { return null; }
  public static void t22(Sb_J x) {}
  public Sb_V f23;
  public static Sb_V g23() { return null; }
  public static void t23(Sb_V x) {}
  public Sb_F f24;
  public static Sb_F g24() { return null; }
  public static void t24(Sb_F x) {}
}
// next class
public class Sb_Ob_assign_0C {
  void m0(Double a) { Double r = a; }
  void m1(Time a) { Double r = a; }
  void m2(Contact a) { Double r = a; }
  void m3(List<SObject> a) { Double r = a; }
  void m4(Schema.SObjectType a) { Double r = a; }
  void m5(DmlException a) { Double r = a; }
  void m6(Sb_Q a) { Double r = a; }
  void m7(Sb_F a) { Double r = a; }
  void m8() { Double r = null; }
  void m9(Account rec) { Double r = rec.BillingLatitude; }
  void m10(Time a) { Time r = a; }
  void m11(Contact a) { Time r = a; }
  void m12(List<SObject> a) { Time r = a; }
  void m13(Schema.SObjectType a) { Time r = a; }
  void m14(DmlException a) { Time r = a; }
  void m15(Sb_Q a) { Time r = a; }
  void m16(Sb_F a) { Time r = a; }
  void m17() { Time r = null; }
  void m18(Contact a) { Contact r = a; }
  void m19(List<SObject> a) { Contact r = a; }
  void m20(Schema.SObjectType a) { Contact r = a; }
  void m21(DmlException a) { Contact r = a; }
  void m22(Sb_Q a) { Contact r = a; }
  void m23(Sb_F a) { Contact r = a; }
  void m24() { Contact r = null; }
  void m25(Account rec) { Contact r = rec.BillingLatitude; }
  void m26(List<SObject> a) { List<SObject> r = a; }
  void m27(List<Object> a) { List<SObject> r = a; }
  void m28(Schema.SObjectType a) { List<SObject> r = a; }
  void m29(DmlException a) { List<SObject> r = a; }
  void m30(Sb_Q a) { List<SObject> r = a; }
  void m31(Sb_F a) { List<SObject> r = a; }
  void m32() { List<SObject> r = null; }
  void m33(Account rec) { List<SObject> r = rec.Contacts; }
  void m34(Schema.SObjectType a) { Schema.SObjectType r = a; }
  void m35(Schema.SObjectField a) { Schema.SObjectType r = a; }
  void m36(DmlException a) { Schema.SObjectType r = a; }
  void m37(Sb_Q a) { Schema.SObjectType r = a; }
  void m38(Sb_F a) { Schema.SObjectType r = a; }
  void m39() { Schema.SObjectType r = null; }
  void m40(DmlException a) { DmlException r = a; }
  void m41(Sb_XException a) { DmlException r = a; }
  void m42(Sb_Q a) { DmlException r = a; }
  void m43(Sb_F a) { DmlException r = a; }
  void m44() { DmlException r = null; }
  void m45(Sb_Q a) { Sb_Q r = a; }
  void m46(Sb_J a) { Sb_Q r = a; }
  void m47(Sb_F a) { Sb_Q r = a; }
  void m48() { Sb_Q r = null; }
  void m49(Sb_F a) { Sb_F r = a; }
  void m50() { Sb_F r = null; }
  void m51(Double a, Double b) { b = a; }
  void m52(Time a, Double b) { b = a; }
  Double m53(Double a) { return a; }
  Double m54(Time a) { return a; }
  void m55(Double a) { Sb_K.t0(a); }
  void m56(Time a) { Sb_K.t0(a); }
  void m57(Time a) { Sb_K.t1(a); }
  void m58(Contact a) { Sb_K.t2(a); }
  void m59(List<SObject> a) { Sb_K.t3(a); }
  void m60(Schema.SObjectType a) { Sb_K.t14(a); }
  void m61(DmlException a) { Sb_K.t17(a); }
  void m62(Sb_F a) { Sb_K.t24(a); }
  void m63(Double a, Sb_K h) { h.f0 = a; }
  void m64(Time a, Sb_K h) { h.f0 = a; }
  void m65(List<Double> l) { Double r = l[0]; }
  void m66(List<Time> l) { Time r = l[0]; }
  void m67(List<Schema.SObjectType> l) { Schema.SObjectType r = l[0]; }
  void m68(List<DmlException> l) { DmlException r = l[0]; }
  void m69(List<Sb_F> l) { Sb_F r = l[0]; }
  void m70(Double a, Account rec) { rec.LastActivityDate = a; }
  void m71(Account rec) { rec.LastActivityDate = null; }
}
