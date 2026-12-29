// What the org says a platform method returns, shown by assigning it where it does not fit.
// helper
public virtual class Sb_P {}
// next class
// helper
public virtual class Sb_C extends Sb_P implements Sb_I {}
// next class
// helper
public interface Sb_I {}
// next class
// helper
public virtual class Sb_U {}
// next class
// helper
public enum Sb_E { A, B }
// next class
// helper
public class Sb_Z {}
// next class
// helper
public class Sb_H {
  public Integer f0;
  public static Integer g0() { return null; }
  public static void t0(Integer x) {}
  public Long f1;
  public static Long g1() { return null; }
  public static void t1(Long x) {}
  public Decimal f2;
  public static Decimal g2() { return null; }
  public static void t2(Decimal x) {}
  public String f3;
  public static String g3() { return null; }
  public static void t3(String x) {}
  public Boolean f4;
  public static Boolean g4() { return null; }
  public static void t4(Boolean x) {}
  public Date f5;
  public static Date g5() { return null; }
  public static void t5(Date x) {}
  public Datetime f6;
  public static Datetime g6() { return null; }
  public static void t6(Datetime x) {}
  public Id f7;
  public static Id g7() { return null; }
  public static void t7(Id x) {}
  public Blob f8;
  public static Blob g8() { return null; }
  public static void t8(Blob x) {}
  public Object f9;
  public static Object g9() { return null; }
  public static void t9(Object x) {}
  public SObject f10;
  public static SObject g10() { return null; }
  public static void t10(SObject x) {}
  public Account f11;
  public static Account g11() { return null; }
  public static void t11(Account x) {}
  public List<String> f12;
  public static List<String> g12() { return null; }
  public static void t12(List<String> x) {}
  public List<Account> f13;
  public static List<Account> g13() { return null; }
  public static void t13(List<Account> x) {}
  public Map<String,String> f14;
  public static Map<String,String> g14() { return null; }
  public static void t14(Map<String,String> x) {}
  public Set<Integer> f15;
  public static Set<Integer> g15() { return null; }
  public static void t15(Set<Integer> x) {}
  public Sb_P f16;
  public static Sb_P g16() { return null; }
  public static void t16(Sb_P x) {}
  public Sb_C f17;
  public static Sb_C g17() { return null; }
  public static void t17(Sb_C x) {}
  public Sb_I f18;
  public static Sb_I g18() { return null; }
  public static void t18(Sb_I x) {}
  public Sb_U f19;
  public static Sb_U g19() { return null; }
  public static void t19(Sb_U x) {}
  public Sb_E f20;
  public static Sb_E g20() { return null; }
  public static void t20(Sb_E x) {}
  public Exception f21;
  public static Exception g21() { return null; }
  public static void t21(Exception x) {}
  public LoggingLevel f22;
  public static LoggingLevel g22() { return null; }
  public static void t22(LoggingLevel x) {}
  public HttpRequest f23;
  public static HttpRequest g23() { return null; }
  public static void t23(HttpRequest x) {}
}
// next class
public class Sb_Oa_results_0C {
  void m0(Approval.LockResult v) { Sb_Z r = v.getErrors(); }
  void m1(SObject v) { Sb_Z r = v.getErrors(); }
  void m2(Approval.ProcessResult v) { Sb_Z r = v.getNewWorkitemIds(); }
  void m3(Auth.JWT v) { Sb_Z r = v.getAdditionalClaims(); }
  void m4(Cache.Partition v, Set<String> p0) { Sb_Z r = v.contains(p0); }
  void m5(Cache.Partition v, String p0) { Sb_Z r = v.get(p0); }
  void m6(Cache.Partition v, Type p0, String p1) { Sb_Z r = v.get(p0, p1); }
  void m7(SObject v, String p0) { Sb_Z r = v.get(p0); }
  void m8(SObject v, Schema.SObjectField p0) { Sb_Z r = v.get(p0); }
  void m9(Cache.Partition v, String p0) { Account r = v.get(p0); }
  void m10(Cache.Partition v, Type p0, String p1) { Account r = v.get(p0, p1); }
  void m11(SObject v, Schema.SObjectField p0) { Account r = v.get(p0); }
  void m12(Cache.Partition v, String p0) { List<Account> r = v.get(p0); }
  void m13(Cache.Partition v, Type p0, String p1) { List<Account> r = v.get(p0, p1); }
  void m14(SObject v, String p0) { List<Account> r = v.get(p0); }
  void m15(SObject v, Schema.SObjectField p0) { List<Account> r = v.get(p0); }
  void m16(Cache.Partition v, String p0) { String r = v.get(p0); }
  void m17(Cache.Partition v, Type p0, String p1) { String r = v.get(p0, p1); }
  void m18(Cache.Partition v) { Sb_Z r = v.getKeys(); }
  void m19(EventBus.ChangeEventHeader v) { Sb_Z r = v.getRecordIds(); }
  void m20(EventBus.ChangeEventHeader v) { Sb_Z r = v.getNulledFields(); }
  void m21(EventBus.ChangeEventHeader v) { Sb_Z r = v.getDiffFields(); }
  void m22(EventBus.ChangeEventHeader v) { Sb_Z r = v.getChangedFields(); }
  void m23(System.Continuation v) { Sb_Z r = v.getRequests(); }
  void m24(Object p0, Continuation p1) { Sb_Z r = System.Test.invokeContinuationMethod(p0, p1); }
  void m25(Object p0, Continuation p1) { Account r = System.Test.invokeContinuationMethod(p0, p1); }
  void m26(Object p0, Continuation p1) { List<Account> r = System.Test.invokeContinuationMethod(p0, p1); }
  void m27(Object p0, Continuation p1) { String r = System.Test.invokeContinuationMethod(p0, p1); }
  void m28(Database.Cursor v, Integer p0, Integer p1) { Sb_Z r = v.fetch(p0, p1); }
  void m29(Database.Cursor v, Integer p0, Integer p1) { Account r = v.fetch(p0, p1); }
  void m30(Database.Cursor v, Integer p0, Integer p1) { List<Account> r = v.fetch(p0, p1); }
  void m31(Database.Cursor v, Integer p0, Integer p1) { String r = v.fetch(p0, p1); }
  void m32(Database.CursorFetchResult v) { Sb_Z r = v.getRecords(); }
  void m33(Database.CursorFetchResult v) { Account r = v.getRecords(); }
  void m34(Database.CursorFetchResult v) { List<Account> r = v.getRecords(); }
  void m35(dataweave.Result v) { Sb_Z r = v.getValue(); }
  void m36(dataweave.Result v) { List<Account> r = v.getValue(); }
  void m37(Database.QueryLocatorIterator v) { Sb_Z r = v.next(); }
  void m38(Database.QueryLocatorIterator v) { Account r = v.next(); }
  void m39(Database.QueryLocatorIterator v) { List<Account> r = v.next(); }
  void m40(Database.QueryLocatorIterator v) { String r = v.next(); }
  void m41(String p0) { Sb_Z r = System.Database.query(p0); }
  void m42(String p0) { Account r = System.Database.query(p0); }
  void m43(String p0) { List<Account> r = System.Database.query(p0); }
  void m44(String p0, Map<String,Object> p1, System.AccessLevel p2) { Sb_Z r = System.Database.queryWithBinds(p0, p1, p2); }
  void m45(String p0, Map<String,Object> p1, System.AccessLevel p2) { Account r = System.Database.queryWithBinds(p0, p1, p2); }
  void m46(Database.Error v) { Sb_Z r = v.getFields(); }
  void m47(Schema.FieldSet v) { Sb_Z r = v.getFields(); }
  void m48(Database.MergeResult v) { Sb_Z r = v.getMergedRecordIds(); }
  void m49(Database.MergeResult v) { Sb_Z r = v.getUpdatedRelatedIds(); }
  void m50(Schema.ChildRelationship v) { Sb_Z r = v.getJunctionIdListNames(); }
  void m51(List<String> p0) { Sb_Z r = System.Schema.describeSObjects(p0); }
  void m52(Schema.SObjectType v) { Sb_Z r = v.newSObject(); }
  void m53(Schema.SObjectType v, Id p0, Boolean p1) { Sb_Z r = v.newSObject(p0, p1); }
  void m54(Schema.SObjectType v, Id p0, Boolean p1) { Account r = v.newSObject(p0, p1); }
  void m55(Schema.SObjectType v) { List<Account> r = v.newSObject(); }
  void m56(Schema.SObjectType v, Id p0, Boolean p1) { List<Account> r = v.newSObject(p0, p1); }
  void m57(Schema.SObjectType v, Id p0, Boolean p1) { String r = v.newSObject(p0, p1); }
  void m58(Schema.SObjectType v) { Sb_Z r = v.getDescribe(); }
  void m59(Schema.DescribeSObjectResult v) { Sb_Z r = v.getChildRelationships(); }
  void m60(Schema.DescribeSObjectResult v) { Sb_Z r = v.getRecordTypeInfosByDeveloperName(); }
  void m61(Schema.DescribeSObjectResult v) { Sb_Z r = v.getRecordTypeInfosByName(); }
  void m62(Schema.DescribeSObjectResult v) { Sb_Z r = v.getRecordTypeInfos(); }
  void m63(Schema.DescribeSObjectResult v) { Sb_Z r = v.getRecordTypeInfosById(); }
  void m64() { Sb_Z r = System.OrgLimits.getMap(); }
  void m65(Schema.DescribeFieldResult v) { Sb_Z r = v.getPicklistValues(); }
  void m66(Schema.DescribeFieldResult v) { Sb_Z r = v.getDefaultValue(); }
  void m67(Datacloud.DuplicateResult v) { Sb_Z r = v.getMatchResults(); }
  void m68(Datacloud.MatchResult v) { Sb_Z r = v.getMatchRecords(); }
  void m69(Datacloud.MatchRecord v) { Sb_Z r = v.getRecord(); }
  void m70(EventBus.SuccessResult v) { Sb_Z r = v.getEventUuids(); }
  void m71(System.QueryException v) { Sb_Z r = v.getInaccessibleFields(); }
  void m72(System.DmlException v, Integer p0) { Sb_Z r = v.getDmlFieldNames(p0); }
  void m73(List<SObject> p0) { Sb_Z r = Datacloud.FindDuplicates.findDuplicates(p0); }
  void m74(List<Id> p0) { Sb_Z r = Datacloud.FindDuplicatesByIds.findDuplicatesByIds(p0); }
  void m75(Datacloud.FindDuplicatesResult v) { Sb_Z r = v.getDuplicateResults(); }
  void m76(Flow.Interview v, String p0) { Sb_Z r = v.getVariableValue(p0); }
  void m77(FormulaEval.FormulaInstance v, Object p0) { Sb_Z r = v.evaluate(p0); }
  void m78(FormulaEval.FormulaInstance v) { Sb_Z r = v.getReferencedFields(); }
  void m79(List<SObject> p0) { Sb_Z r = System.Formula.recalculateFormulas(p0); }
  void m80(System.HttpResponse v) { Sb_Z r = v.getHeaderKeys(); }
  void m81(Invocable.Action.Result v) { Sb_Z r = v.getOutputParameters(); }
  void m82(String p0) { Sb_Z r = System.JSON.deserializeUntyped(p0); }
  void m83(String p0, System.Type p1) { Sb_Z r = System.JSON.deserialize(p0, p1); }
  void m84(String p0, System.Type p1) { Sb_Z r = System.JSON.deserializeStrict(p0, p1); }
  void m85(System.JSONParser v, System.Type p0) { Sb_Z r = v.readValueAs(p0); }
  void m86(System.JSONParser v, System.Type p0) { Sb_Z r = v.readValueAsStrict(p0); }
  void m87(Messaging.SingleEmailMessage v) { Sb_Z r = v.getToAddresses(); }
  void m88(Messaging.SingleEmailMessage v) { Sb_Z r = v.getCcAddresses(); }
  void m89(Messaging.SingleEmailMessage v) { Sb_Z r = v.getBccAddresses(); }
  void m90(Messaging.SingleEmailMessage v) { Sb_Z r = v.getFileAttachments(); }
  void m91(List<Messaging.Email> p0) { Sb_Z r = System.Messaging.sendEmail(p0); }
  void m92(List<Messaging.Email> p0, Boolean p1) { Sb_Z r = System.Messaging.sendEmail(p0, p1); }
  void m93(Metadata.DeployContainer v) { Sb_Z r = v.getMetadata(); }
  void m94() { Sb_Z r = System.OrgLimits.getAll(); }
  void m95(AccessType p0, List<SObject> p1) { Sb_Z r = System.Security.stripInaccessible(p0, p1); }
  void m96(System.SObjectAccessDecision v) { Sb_Z r = v.getRemovedFields(); }
  void m97(System.SObjectAccessDecision v) { Sb_Z r = v.getModifiedIndexes(); }
  void m98(Site.ExternalUserCreateException v) { Sb_Z r = v.getDisplayMessages(); }
  void m99(SObject v, String p0, Object p1) { Sb_Z r = v.put(p0, p1); }
  void m100(SObject v, Schema.SObjectField p0, Object p1) { Sb_Z r = v.put(p0, p1); }
  void m101(SObject v, String p0, Object p1) { Account r = v.put(p0, p1); }
  void m102(SObject v, Schema.SObjectField p0, Object p1) { Account r = v.put(p0, p1); }
  void m103(SObject v, String p0, Object p1) { List<Account> r = v.put(p0, p1); }
  void m104(SObject v, Schema.SObjectField p0, Object p1) { List<Account> r = v.put(p0, p1); }
  void m105(SObject v, Schema.SObjectField p0, Object p1) { String r = v.put(p0, p1); }
  void m106(SObject v) { Sb_Z r = v.clone(); }
  void m107(SObject v, Boolean p0) { Sb_Z r = v.clone(p0); }
  void m108(SObject v, Boolean p0) { Account r = v.clone(p0); }
  void m109(SObject v) { List<Account> r = v.clone(); }
  void m110(SObject v, Boolean p0) { List<Account> r = v.clone(p0); }
  void m111(SObject v, Boolean p0) { String r = v.clone(p0); }
  void m112(SObject v) { Sb_Z r = v.getPopulatedFieldsAsMap(); }
  void m113(SObject v, String p0) { Sb_Z r = v.getSObject(p0); }
  void m114(SObject v, String p0) { Sb_Z r = v.getSObjects(p0); }
  void m115(SObject v, String p0) { List<Account> r = v.getSObjects(p0); }
  void m116(SObject v, Schema.SObjectField p0) { List<Account> r = v.getSObjects(p0); }
  void m117(SObject v, String p0, SObject p1) { Sb_Z r = v.putSObject(p0, p1); }
  void m118(ApexPages.StandardSetController v) { Sb_Z r = v.getSelected(); }
  void m119(ApexPages.StandardSetController v) { List<Account> r = v.getSelected(); }
  void m120(Type p0, StubProvider p1) { Sb_Z r = Test.createStub(p0, p1); }
  void m121(Schema.SObjectType p0, String p1) { Sb_Z r = Test.loadData(p0, p1); }
  void m122(Schema.SObjectType p0, String p1) { List<Account> r = Test.loadData(p0, p1); }
  void m123(System.Type v) { Sb_Z r = v.newInstance(); }
  void m124(VisualEditor.DynamicPickListRows v) { Sb_Z r = v.getDataRows(); }
  void m125(System.PageReference v) { Sb_Z r = v.getParameters(); }
  void m126(System.PageReference v) { Sb_Z r = v.getHeaders(); }
  void m127(System.PageReference v) { Sb_Z r = v.getCookies(); }
  void m128(System.Pattern v, String p0) { Sb_Z r = v.split(p0); }
  void m129(System.Pattern v, String p0, Integer p1) { Sb_Z r = v.split(p0, p1); }
}
