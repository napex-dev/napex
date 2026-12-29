// Child relationships taken as one record, exceptions, interfaces, platform results and Time beside other temporals.
// helper
public class Sb_Z {}
// next class
// helper
public virtual class Sb_P {}
// next class
// helper
public class Sb_Q extends Sb_P {}
// next class
// helper
public virtual class Sb_XException extends Exception {}
// next class
// helper
public class Sb_YException extends Sb_XException {}
// next class
// helper
public interface Sb_I {}
// next class
// helper
public interface Sb_J extends Sb_I {}
// next class
// helper
public enum Sb_E { A }
// next class
// helper
public class Sb_H {
  public static void d(Double x) {}
  public static void c(Decimal x) {}
  public static void a(Account x) {}
  public static void s(SObject x) {}
}
// next class
public class Sb_Of_Fact_0C {
  void m0(Decimal a, Double b) { Sb_Z r = a ?? b; }
  void m1(Boolean x, Decimal a, Double b) { Sb_Z r = x ? a : b; }
  void m2(Decimal a, Double b) { Sb_Z r = a === b; }
  void m3(Decimal a, Double b) { Sb_Z r = a == b; }
  void m4(Decimal a) { Double r = a; }
  void m5(Decimal a) { Sb_Z r = (Double) a; }
  void m6(Decimal a) { Boolean r = a instanceof Double; }
  void m7(Double a, Decimal b) { Sb_Z r = a ?? b; }
  void m8(Boolean x, Double a, Decimal b) { Sb_Z r = x ? a : b; }
  void m9(Double a, Decimal b) { Sb_Z r = a === b; }
  void m10(Double a, Decimal b) { Sb_Z r = a == b; }
  void m11(Double a) { Decimal r = a; }
  void m12(Double a) { Sb_Z r = (Decimal) a; }
  void m13(Double a) { Boolean r = a instanceof Decimal; }
  void m14(Integer a, Double b) { Sb_Z r = a ?? b; }
  void m15(Boolean x, Integer a, Double b) { Sb_Z r = x ? a : b; }
  void m16(Integer a, Double b) { Sb_Z r = a === b; }
  void m17(Integer a, Double b) { Sb_Z r = a == b; }
  void m18(Integer a) { Double r = a; }
  void m19(Integer a) { Sb_Z r = (Double) a; }
  void m20(Integer a) { Boolean r = a instanceof Double; }
  void m21(Long a, Double b) { Sb_Z r = a ?? b; }
  void m22(Boolean x, Long a, Double b) { Sb_Z r = x ? a : b; }
  void m23(Long a, Double b) { Sb_Z r = a === b; }
  void m24(Long a, Double b) { Sb_Z r = a == b; }
  void m25(Long a) { Double r = a; }
  void m26(Long a) { Sb_Z r = (Double) a; }
  void m27(Long a) { Boolean r = a instanceof Double; }
  void m28(Decimal a) { Sb_H.d(a); }
  void m29(Decimal a) { Sb_H.c(a); }
  void m30(Integer a) { Sb_H.d(a); }
  void m31(Integer a) { Sb_H.c(a); }
  void m32(Long a) { Sb_H.d(a); }
  void m33(Long a) { Sb_H.c(a); }
  void m34(Double a) { Sb_H.d(a); }
  void m35(Double a) { Sb_H.c(a); }
  void m36(Decimal a) { Sb_H.d(a + 1); }
  void m37() { Sb_H.d(1.5); }
  void m38(Exception a) { DmlException r = a; }
  void m39(Exception a) { Sb_Z r = (DmlException) a; }
  void m40(Exception a) { Boolean r = a instanceof DmlException; }
  void m41(Exception a, DmlException b) { Sb_Z r = a == b; }
  void m42(Exception a) { Sb_XException r = a; }
  void m43(Exception a) { Sb_Z r = (Sb_XException) a; }
  void m44(Exception a) { Boolean r = a instanceof Sb_XException; }
  void m45(Exception a, Sb_XException b) { Sb_Z r = a == b; }
  void m46(Sb_XException a) { DmlException r = a; }
  void m47(Sb_XException a) { Sb_Z r = (DmlException) a; }
  void m48(Sb_XException a) { Boolean r = a instanceof DmlException; }
  void m49(Sb_XException a, DmlException b) { Sb_Z r = a == b; }
  void m50(DmlException a) { Sb_XException r = a; }
  void m51(DmlException a) { Sb_Z r = (Sb_XException) a; }
  void m52(DmlException a) { Boolean r = a instanceof Sb_XException; }
  void m53(DmlException a, Sb_XException b) { Sb_Z r = a == b; }
  void m54(DmlException a) { QueryException r = a; }
  void m55(DmlException a) { Sb_Z r = (QueryException) a; }
  void m56(DmlException a) { Boolean r = a instanceof QueryException; }
  void m57(DmlException a, QueryException b) { Sb_Z r = a == b; }
  void m58(QueryException a) { Exception r = a; }
  void m59(QueryException a) { Sb_Z r = (Exception) a; }
  void m60(QueryException a) { Boolean r = a instanceof Exception; }
  void m61(QueryException a, Exception b) { Sb_Z r = a == b; }
  void m62(Sb_YException a) { Sb_XException r = a; }
  void m63(Sb_YException a) { Sb_Z r = (Sb_XException) a; }
  void m64(Sb_YException a) { Boolean r = a instanceof Sb_XException; }
  void m65(Sb_YException a, Sb_XException b) { Sb_Z r = a == b; }
  void m66(Sb_XException a) { Sb_YException r = a; }
  void m67(Sb_XException a) { Sb_Z r = (Sb_YException) a; }
  void m68(Sb_XException a) { Boolean r = a instanceof Sb_YException; }
  void m69(Sb_XException a, Sb_YException b) { Sb_Z r = a == b; }
  void m70(Sb_J a) { Sb_I r = a; }
  void m71(Sb_J a) { Sb_Z r = (Sb_I) a; }
  void m72(Sb_J a) { Boolean r = a instanceof Sb_I; }
  void m73(Sb_J a, Sb_I b) { Sb_Z r = a == b; }
  void m74(Sb_I a) { Sb_J r = a; }
  void m75(Sb_I a) { Sb_Z r = (Sb_J) a; }
  void m76(Sb_I a) { Boolean r = a instanceof Sb_J; }
  void m77(Sb_I a, Sb_J b) { Sb_Z r = a == b; }
  void m78(Schema.DescribeSObjectResult a) { Schema.DescribeFieldResult r = a; }
  void m79(Schema.DescribeSObjectResult a) { Sb_Z r = (Schema.DescribeFieldResult) a; }
  void m80(Schema.DescribeSObjectResult a) { Boolean r = a instanceof Schema.DescribeFieldResult; }
  void m81(Schema.DescribeSObjectResult a, Schema.DescribeFieldResult b) { Sb_Z r = a == b; }
  void m82(HttpRequest a) { HttpResponse r = a; }
  void m83(HttpRequest a) { Sb_Z r = (HttpResponse) a; }
  void m84(HttpRequest a) { Boolean r = a instanceof HttpResponse; }
  void m85(HttpRequest a, HttpResponse b) { Sb_Z r = a == b; }
  void m86(HttpRequest a) { Sb_Z r = (Comparable) a; }
  void m87(HttpRequest a) { Boolean r = a instanceof Comparable; }
  void m88(Sb_P a) { Comparable r = a; }
  void m89(Sb_P a) { Sb_Z r = (Comparable) a; }
  void m90(Sb_P a) { Boolean r = a instanceof Comparable; }
  void m91(Sb_P a, Comparable b) { Sb_Z r = a == b; }
  void m92(Sb_E a) { Comparable r = a; }
  void m93(Sb_E a) { Sb_Z r = (Comparable) a; }
  void m94(Sb_E a) { Boolean r = a instanceof Comparable; }
  void m95(Sb_E a, Comparable b) { Sb_Z r = a == b; }
  void m96(Integer a) { Comparable r = a; }
  void m97(Integer a) { Sb_Z r = (Comparable) a; }
  void m98(Integer a) { Boolean r = a instanceof Comparable; }
  void m99(Integer a, Comparable b) { Sb_Z r = a == b; }
  void m100(String a) { Comparable r = a; }
  void m101(String a) { Sb_Z r = (Comparable) a; }
  void m102(String a) { Boolean r = a instanceof Comparable; }
  void m103(String a, Comparable b) { Sb_Z r = a == b; }
  void m104(Sb_I a) { Comparable r = a; }
  void m105(Sb_I a) { Sb_Z r = (Comparable) a; }
  void m106(Sb_I a) { Boolean r = a instanceof Comparable; }
  void m107(Sb_I a, Comparable b) { Sb_Z r = a == b; }
  void m108(Sb_I a) { Boolean r = a instanceof Database.Batchable<SObject>; }
  void m109(Database.QueryLocator a) { Iterable<SObject> r = a; }
  void m110(Database.QueryLocator a) { Sb_Z r = (Iterable<SObject>) a; }
  void m111(Database.QueryLocator a, Iterable<SObject> b) { Sb_Z r = a == b; }
  void m112(List<Sb_Q> a) { List<Sb_P> r = a; }
  void m113(List<Sb_Q> a) { Sb_Z r = (List<Sb_P>) a; }
  void m114(List<Sb_Q> a) { Boolean r = a instanceof List<Sb_P>; }
  void m115(List<Sb_Q> a, List<Sb_P> b) { Sb_Z r = a == b; }
  void m116(List<Sb_P> a) { List<Sb_Q> r = a; }
  void m117(List<Sb_P> a) { Sb_Z r = (List<Sb_Q>) a; }
  void m118(List<Sb_P> a) { Boolean r = a instanceof List<Sb_Q>; }
  void m119(List<Sb_P> a, List<Sb_Q> b) { Sb_Z r = a == b; }
  void m120(List<Sb_J> a) { List<Sb_I> r = a; }
  void m121(List<Sb_J> a) { Sb_Z r = (List<Sb_I>) a; }
  void m122(List<Sb_J> a) { Boolean r = a instanceof List<Sb_I>; }
  void m123(List<Sb_J> a, List<Sb_I> b) { Sb_Z r = a == b; }
  void m124(Set<Sb_Q> a) { Set<Sb_P> r = a; }
  void m125(Set<Sb_Q> a) { Sb_Z r = (Set<Sb_P>) a; }
  void m126(Set<Sb_Q> a) { Boolean r = a instanceof Set<Sb_P>; }
  void m127(Set<Sb_Q> a, Set<Sb_P> b) { Sb_Z r = a == b; }
  void m128(List<Exception> a) { List<Sb_XException> r = a; }
  void m129(List<Exception> a) { Sb_Z r = (List<Sb_XException>) a; }
  void m130(List<Exception> a) { Boolean r = a instanceof List<Sb_XException>; }
  void m131(List<Exception> a, List<Sb_XException> b) { Sb_Z r = a == b; }
  void m132(Account rec) { Contact r = rec.Contacts; }
  void m133(Account rec) { Contact r = rec.getSObjects('Contacts'); }
  void m134(Account rec) { Sb_Z r = (Contact) rec.Contacts; }
  void m135(Account rec) { SObject r = rec.Contacts; }
  void m136(Account rec) { SObject r = rec.getSObjects('Contacts'); }
  void m137(Account rec) { Sb_Z r = (SObject) rec.Contacts; }
  void m138(Account rec) { Account r = rec.Contacts; }
  void m139(Account rec) { Account r = rec.getSObjects('Contacts'); }
  void m140(Account rec) { Sb_Z r = (Account) rec.Contacts; }
  void m141(Account rec) { List<Contact> r = rec.Contacts; }
  void m142(Account rec) { List<Contact> r = rec.getSObjects('Contacts'); }
  void m143(Account rec) { Sb_Z r = (List<Contact>) rec.Contacts; }
  void m144(Account rec) { List<SObject> r = rec.Contacts; }
  void m145(Account rec) { List<SObject> r = rec.getSObjects('Contacts'); }
  void m146(Account rec) { Sb_Z r = (List<SObject>) rec.Contacts; }
  void m147(Account rec) { Object r = rec.Contacts; }
  void m148(Account rec) { Object r = rec.getSObjects('Contacts'); }
  void m149(Account rec) { Sb_Z r = (Object) rec.Contacts; }
  void m150(Account rec) { Id r = rec.Contacts; }
  void m151(Account rec) { Id r = rec.getSObjects('Contacts'); }
  void m152(Account rec) { Sb_Z r = (Id) rec.Contacts; }
  void m153(Account rec) { List<Account> r = rec.Contacts; }
  void m154(Account rec) { List<Account> r = rec.getSObjects('Contacts'); }
  void m155(Account rec) { Sb_Z r = (List<Account>) rec.Contacts; }
  void m156(Account rec) { Sb_H.s(rec.Contacts); }
  void m157(Account rec) { Sb_H.a(rec.Contacts); }
  void m158(Account rec) { for (Contact c : rec.Contacts) {} }
  void m159(Account rec) { String s = rec.Contacts.Name; }
  void m160(Account rec) { Contact c = rec.Contacts.get(0); }
  void m161(Account rec) { rec.CreatedBy = null; }
  void m162(Account rec) { rec.LastModifiedBy = null; }
  void m163(Account rec) { rec.Owner = null; }
  void m164(Account rec) { rec.Parent = null; }
  void m165(Account rec) { rec.MasterRecord = null; }
  void m166(Account rec) { Account r = rec.getSObject('Owner'); }
  void m167(Account rec) { Contact r = rec.getSObject('Owner'); }
  void m168(Account rec) { SObject r = rec.getSObject('Owner'); }
  void m169(Account rec) { List<Account> r = rec.getSObject('Owner'); }
  void m170(Account rec) { List<SObject> r = rec.getSObject('Owner'); }
  void m171(Account rec) { Account r = rec.clone(); }
  void m172(Account rec) { Contact r = rec.clone(); }
  void m173(Account rec) { SObject r = rec.clone(); }
  void m174(Account rec) { List<Account> r = rec.clone(); }
  void m175(Account rec) { List<SObject> r = rec.clone(); }
  void m176(Account rec) { Account r = rec.clone(false, true); }
  void m177(Account rec) { Contact r = rec.clone(false, true); }
  void m178(Account rec) { SObject r = rec.clone(false, true); }
  void m179(Account rec) { List<Account> r = rec.clone(false, true); }
  void m180(Account rec) { List<SObject> r = rec.clone(false, true); }
  void m181(Account rec) { Account r = rec.putSObject('Parent', rec); }
  void m182(Account rec) { Contact r = rec.putSObject('Parent', rec); }
  void m183(Account rec) { SObject r = rec.putSObject('Parent', rec); }
  void m184(Account rec) { List<Account> r = rec.putSObject('Parent', rec); }
  void m185(Account rec) { List<SObject> r = rec.putSObject('Parent', rec); }
  void m186(Account rec) { Account r = rec.get('Name'); }
  void m187(Account rec) { Contact r = rec.get('Name'); }
  void m188(Account rec) { SObject r = rec.get('Name'); }
  void m189(Account rec) { List<Account> r = rec.get('Name'); }
  void m190(Account rec) { List<SObject> r = rec.get('Name'); }
  void m191(Account rec) { Account r = rec.getPopulatedFieldsAsMap(); }
  void m192(Account rec) { Contact r = rec.getPopulatedFieldsAsMap(); }
  void m193(Account rec) { SObject r = rec.getPopulatedFieldsAsMap(); }
  void m194(Account rec) { List<Account> r = rec.getPopulatedFieldsAsMap(); }
  void m195(Account rec) { List<SObject> r = rec.getPopulatedFieldsAsMap(); }
  void m196(Account rec) { Account r = Database.query('SELECT Id FROM Account')[0]; }
  void m197(Account rec) { Contact r = Database.query('SELECT Id FROM Account')[0]; }
  void m198(Account rec) { SObject r = Database.query('SELECT Id FROM Account')[0]; }
  void m199(Account rec) { List<Account> r = Database.query('SELECT Id FROM Account')[0]; }
}
// next class
public class Sb_Of_Fact_1C {
  void m0(Account rec) { List<SObject> r = Database.query('SELECT Id FROM Account')[0]; }
  void m1(Account rec) { Account r = Database.query('SELECT Id FROM Account').get(0); }
  void m2(Account rec) { Contact r = Database.query('SELECT Id FROM Account').get(0); }
  void m3(Account rec) { SObject r = Database.query('SELECT Id FROM Account').get(0); }
  void m4(Account rec) { List<Account> r = Database.query('SELECT Id FROM Account').get(0); }
  void m5(Account rec) { List<SObject> r = Database.query('SELECT Id FROM Account').get(0); }
  void m6(Account rec) { Account r = Database.getQueryLocator('SELECT Id FROM Account'); }
  void m7(Account rec) { Contact r = Database.getQueryLocator('SELECT Id FROM Account'); }
  void m8(Account rec) { SObject r = Database.getQueryLocator('SELECT Id FROM Account'); }
  void m9(Account rec) { List<Account> r = Database.getQueryLocator('SELECT Id FROM Account'); }
  void m10(Account rec) { List<SObject> r = Database.getQueryLocator('SELECT Id FROM Account'); }
  void m11(Account rec) { for (Account r : Database.query('SELECT Id FROM Account')) {} }
  void m12(Account rec) { Account[] r = Database.query('SELECT Id FROM Account'); }
  void m13(Account rec) { for (Account r : rec.getSObjects('Contacts')) {} }
  void m14(Account rec) { Account[] r = rec.getSObjects('Contacts'); }
  void m15(Time a, Datetime b) { Boolean r = a < b; }
  void m16(Time a, Datetime b) { Boolean r = a == b; }
  void m17(Time a, Datetime b) { Boolean r = a === b; }
  void m18(Datetime a, Time b) { Boolean r = a < b; }
  void m19(Datetime a, Time b) { Boolean r = a == b; }
  void m20(Datetime a, Time b) { Boolean r = a === b; }
  void m21(Time a, Date b) { Boolean r = a < b; }
  void m22(Time a, Date b) { Boolean r = a == b; }
  void m23(Time a, Date b) { Boolean r = a === b; }
  void m24(Time a, Time b) { Boolean r = a < b; }
  void m25(Time a, Time b) { Boolean r = a == b; }
  void m26(Time a, Time b) { Boolean r = a === b; }
  void m27(Id i) { Database.emptyRecycleBin(new List<Id>{ i }).size(); }
  void m28(Id i) { List<Database.EmptyRecycleBinResult> r = Database.emptyRecycleBin(new List<Id>{ i }); }
  void m29(Id i) { List<Database.UndeleteResult> r = Database.undelete(new List<Id>{ i }); }
  void m30(Account a) { Database.EmptyRecycleBinResult r = Database.emptyRecycleBin(a); }
}
