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
public class Sb_D extends Sb_C {}
// next class
// helper
public interface Sb_H extends Sb_I {}
// next class
// helper
public virtual class Sb_Q {}
// next class
// helper
public virtual class Sb_R extends Sb_Q implements Sb_J {}
// next class
// helper
public interface Sb_J {}
// next class
// helper
public class Sb_S extends Sb_R {}
// next class
// helper
public class Sb_OrderA implements Comparator<SObject> { public Integer compare(SObject a, SObject b) { return 0; } }
// next class
// helper
public class Sb_OrderB implements Comparator<Sb_R> { public Integer compare(Sb_R a, Sb_R b) { return 0; } }
// next class
// helper
public class Sb_CallA implements Callable { public Object call(String a, Map<String, Object> b) { return null; } }
// next class
// helper
public virtual class Sb_QueueA implements Queueable, Database.AllowsCallouts { public void execute(QueueableContext c) {} }
// next class
// helper
public class Sb_QueueB extends Sb_QueueA implements Sb_I {}
// next class
public class Sb_K304_0 {
  void m0(List<Account> a, Comparator<SObject> c) { a.sort(c); }
  void m1(List<Account> a, Comparator<Account> c) { a.sort(c); }
  void m2(List<Account> a, Comparator<Object> c) { a.sort(c); }
  void m3(List<Account> a, Comparator<Sb_P> c) { a.sort(c); }
  void m4(List<Account> a, Comparator<Sb_C> c) { a.sort(c); }
  void m5(List<Account> a, Comparator<Sb_D> c) { a.sort(c); }
  void m6(List<Account> a, Comparator<String> c) { a.sort(c); }
  void m7(List<Account> a, Comparator<Id> c) { a.sort(c); }
  void m8(List<Account> a, Comparable c) { a.sort(c); }
  void m9(List<Account> a, Sb_CallA c) { a.sort(c); }
  void m10(List<SObject> a, Comparator<Account> c) { a.sort(c); }
  void m11(List<SObject> a, Comparator<Sb_P> c) { a.sort(c); }
  void m12(List<SObject> a, Comparator<Sb_C> c) { a.sort(c); }
  void m13(List<SObject> a, Comparator<Sb_D> c) { a.sort(c); }
  void m14(List<SObject> a, Comparator<String> c) { a.sort(c); }
  void m15(List<SObject> a, Comparator<Id> c) { a.sort(c); }
  void m16(List<SObject> a, Comparable c) { a.sort(c); }
  void m17(List<SObject> a, Sb_CallA c) { a.sort(c); }
  void m18(List<Sb_C> a, Comparator<SObject> c) { a.sort(c); }
  void m19(List<Sb_C> a, Comparator<Account> c) { a.sort(c); }
  void m20(List<Sb_C> a, Comparator<Sb_D> c) { a.sort(c); }
  void m21(List<Sb_C> a, Comparator<String> c) { a.sort(c); }
  void m22(List<Sb_C> a, Comparator<Id> c) { a.sort(c); }
  void m23(List<Sb_C> a, Comparable c) { a.sort(c); }
  void m24(List<Sb_C> a, Sb_OrderA c) { a.sort(c); }
  void m25(List<Sb_C> a, Sb_CallA c) { a.sort(c); }
  void m26(List<String> a, Comparator<SObject> c) { a.sort(c); }
  void m27(List<String> a, Comparator<Account> c) { a.sort(c); }
  void m28(List<String> a, Comparator<Sb_P> c) { a.sort(c); }
  void m29(List<String> a, Comparator<Sb_C> c) { a.sort(c); }
  void m30(List<Contact> a, Comparator<Sb_Q> c) { a.sort(c); }
  void m31(List<Contact> a, Comparator<Sb_R> c) { a.sort(c); }
  void m32(List<Contact> a, Comparator<Sb_S> c) { a.sort(c); }
  void m33(List<Contact> a, Comparator<Sb_J> c) { a.sort(c); }
  void m34(List<Contact> a, Comparator<Integer> c) { a.sort(c); }
  void m35(List<Contact> a, Comparator<List<Sb_R>> c) { a.sort(c); }
  void m36(List<Contact> a, Sb_OrderB c) { a.sort(c); }
  void m37(List<Contact> a, Comparator<Decimal> c) { a.sort(c); }
  void m38(List<Contact> a, Comparator<Long> c) { a.sort(c); }
  void m39(List<Contact> a, Comparator<Double> c) { a.sort(c); }
  void m40(List<Contact> a, Comparator<Datetime> c) { a.sort(c); }
  void m41(List<Contact> a, Comparator<Exception> c) { a.sort(c); }
  void m42(List<Id> a, Comparator<Contact> c) { a.sort(c); }
  void m43(List<Id> a, Comparator<Sb_Q> c) { a.sort(c); }
  void m44(List<Id> a, Comparator<Sb_R> c) { a.sort(c); }
  void m45(List<Id> a, Comparator<Sb_S> c) { a.sort(c); }
  void m46(List<Id> a, Comparator<Sb_J> c) { a.sort(c); }
  void m47(List<Id> a, Comparator<Integer> c) { a.sort(c); }
  void m48(List<Id> a, Comparator<List<Sb_R>> c) { a.sort(c); }
  void m49(List<Id> a, Comparator<Decimal> c) { a.sort(c); }
  void m50(List<Id> a, Comparator<Long> c) { a.sort(c); }
  void m51(List<Id> a, Comparator<Double> c) { a.sort(c); }
  void m52(List<Id> a, Comparator<Datetime> c) { a.sort(c); }
  void m53(List<Id> a, Comparator<Exception> c) { a.sort(c); }
  void m54(List<Sb_R> a, Comparator<Contact> c) { a.sort(c); }
  void m55(List<Sb_R> a, Comparator<Sb_S> c) { a.sort(c); }
  void m56(List<Sb_R> a, Comparator<Integer> c) { a.sort(c); }
  void m57(List<Sb_R> a, Comparator<List<Sb_R>> c) { a.sort(c); }
  void m58(List<Sb_R> a, Comparator<Decimal> c) { a.sort(c); }
  void m59(List<Sb_R> a, Comparator<Long> c) { a.sort(c); }
  void m60(List<Sb_R> a, Comparator<Double> c) { a.sort(c); }
  void m61(List<Sb_R> a, Comparator<Datetime> c) { a.sort(c); }
  void m62(List<Sb_R> a, Comparator<Exception> c) { a.sort(c); }
  void m63(List<Sb_J> a, Comparator<Contact> c) { a.sort(c); }
  void m64(List<Sb_J> a, Comparator<Sb_Q> c) { a.sort(c); }
  void m65(List<Sb_J> a, Comparator<List<Sb_R>> c) { a.sort(c); }
  void m66(List<Decimal> a, Comparator<Sb_J> c) { a.sort(c); }
  void m67(Sb_CallA a) { System.enqueueJob(a); }
  void m68(Sb_CallA a) { Database.executeBatch(a); }
  void m69(Sb_CallA a) { Database.executeBatch(a, 10); }
  void m70(Sb_CallA a) { System.schedule('a', 'b', a); }
  void m71(Sb_CallA a) { Test.setMock(HttpCalloutMock.class, a); }
  void m72(Sb_CallA a) { System.attachFinalizer(a); }
  void m73(Sb_CallA a) { String.join(a, ','); }
  void m74(Sb_CallA a) { new List<Sb_R>().sort(a); }
  void m75(Sb_CallA a) { new List<Sb_R>().addAll(a); }
  void m76(Sb_CallA a) { Database.insert(a); }
  void m77(Sb_QueueA a) { Database.executeBatch(a); }
  void m78(Sb_QueueA a) { Database.executeBatch(a, 10); }
  void m79(Sb_QueueA a) { System.schedule('a', 'b', a); }
  void m80(Sb_QueueA a) { String.join(a, ','); }
  void m81(Sb_QueueA a) { new List<Sb_R>().sort(a); }
  void m82(Sb_QueueA a) { new List<Sb_R>().addAll(a); }
  void m83(Sb_QueueA a) { Database.insert(a); }
  void m84(Sb_QueueB a) { Database.executeBatch(a); }
  void m85(Sb_QueueB a) { Database.executeBatch(a, 10); }
  void m86(Sb_QueueB a) { System.schedule('a', 'b', a); }
  void m87(Sb_QueueB a) { String.join(a, ','); }
  void m88(Sb_QueueB a) { new List<Sb_R>().sort(a); }
  void m89(Sb_QueueB a) { new List<Sb_R>().addAll(a); }
  void m90(Sb_QueueB a) { Database.insert(a); }
  void m91(Comparable a) { Database.executeBatch(a); }
  void m92(Comparable a) { Database.executeBatch(a, 10); }
  void m93(Comparable a) { System.schedule('a', 'b', a); }
  void m94(Comparable a) { String.join(a, ','); }
  void m95(Comparable a) { new List<Sb_R>().sort(a); }
  void m96(Comparable a) { new List<Sb_R>().addAll(a); }
  void m97(Comparable a) { Database.insert(a); }
  void m98(Queueable a) { Database.executeBatch(a); }
  void m99(Queueable a) { Database.executeBatch(a, 10); }
  void m100(Queueable a) { System.schedule('a', 'b', a); }
  void m101(Queueable a) { String.join(a, ','); }
  void m102(Queueable a) { new List<Sb_R>().sort(a); }
  void m103(Queueable a) { new List<Sb_R>().addAll(a); }
  void m104(Queueable a) { Database.insert(a); }
  void m105(Comparator<Sb_R> a) { Database.executeBatch(a); }
  void m106(Comparator<Sb_R> a) { Database.executeBatch(a, 10); }
  void m107(Comparator<Sb_R> a) { System.schedule('a', 'b', a); }
  void m108(Comparator<Sb_R> a) { String.join(a, ','); }
  void m109(Comparator<Sb_R> a) { new List<Sb_R>().addAll(a); }
  void m110(Comparator<Sb_R> a) { Database.insert(a); }
  void m111(Iterator<Sb_R> a) { new List<Sb_R>().sort(a); }
  void m112(Sb_CallA a) { Callable b = a; }
  void m113(Sb_CallA a) { Queueable b = a; }
  void m114(Sb_CallA a) { Database.AllowsCallouts b = a; }
  void m115(Sb_CallA a) { Schedulable b = a; }
  void m116(Sb_CallA a) { Comparable b = a; }
  void m117(Sb_CallA a) { Database.Batchable<SObject> b = a; }
  void m118(Sb_CallA a) { Sb_P b = a; }
  void m119(Sb_CallA a) { Object b = a; }
  void m120(Sb_QueueA a) { Queueable b = a; }
  void m121(Comparable a) { Schedulable b = a; }
  void m122(Comparable a) { Database.Batchable<Account> b = a; }
  void m123(Comparable a) { Database.Batchable<SObject> b = a; }
  void m124(Comparable a) { Database.Batchable<String> b = a; }
  void m125(Comparable a) { HttpCalloutMock b = a; }
  void m126(Comparable a) { Iterator<Sb_R> b = a; }
  void m127(List<Sb_CallA> a) { List<Callable> b = a; }
  void m128(List<Sb_CallA> a) { List<Queueable> b = a; }
  void m129(List<Sb_CallA> a) { List<Database.AllowsCallouts> b = a; }
  void m130(List<Sb_CallA> a) { List<Schedulable> b = a; }
  void m131(List<Sb_CallA> a) { List<Comparable> b = a; }
  void m132(List<Sb_CallA> a) { List<Database.Batchable<SObject>> b = a; }
  void m133(List<Sb_CallA> a) { List<Sb_P> b = a; }
  void m134(List<Sb_CallA> a) { List<Object> b = a; }
  void m135(List<Sb_QueueA> a) { List<Queueable> b = a; }
  void m136(List<Comparable> a) { List<Schedulable> b = a; }
  void m137(List<Comparable> a) { List<Database.Batchable<Account>> b = a; }
  void m138(List<Comparable> a) { List<Database.Batchable<SObject>> b = a; }
  void m139(List<Comparable> a) { List<Database.Batchable<String>> b = a; }
  void m140(List<Comparable> a) { List<HttpCalloutMock> b = a; }
  void m141(List<Comparable> a) { List<Iterator<Sb_R>> b = a; }
  void m142(Map<String, Sb_CallA> a) { Map<String, Callable> b = a; }
  void m143(Map<String, Sb_CallA> a) { Map<String, Queueable> b = a; }
  void m144(Map<String, Sb_CallA> a) { Map<String, Database.AllowsCallouts> b = a; }
  void m145(Map<String, Sb_CallA> a) { Map<String, Schedulable> b = a; }
  void m146(Map<String, Sb_CallA> a) { Map<String, Comparable> b = a; }
  void m147(Map<String, Sb_CallA> a) { Map<String, Database.Batchable<SObject>> b = a; }
  void m148(Map<String, Sb_CallA> a) { Map<String, Sb_P> b = a; }
  void m149(Map<String, Sb_CallA> a) { Map<String, String> b = a; }
  void m150(Map<String, Sb_CallA> a) { Map<String, Object> b = a; }
  void m151(Map<String, Sb_QueueA> a) { Map<String, Queueable> b = a; }
  void m152(Map<String, Sb_QueueA> a) { Map<String, String> b = a; }
  void m153(Map<String, Sb_QueueB> a) { Map<String, String> b = a; }
  void m154(Map<String, Comparable> a) { Map<String, Schedulable> b = a; }
  void m155(Map<String, Comparable> a) { Map<String, Database.Batchable<Account>> b = a; }
  void m156(Map<String, Comparable> a) { Map<String, Database.Batchable<SObject>> b = a; }
  void m157(Map<String, Comparable> a) { Map<String, Database.Batchable<String>> b = a; }
  void m158(Map<String, Comparable> a) { Map<String, HttpCalloutMock> b = a; }
  void m159(Map<String, Comparable> a) { Map<String, Iterator<Sb_R>> b = a; }
  void m160(Sb_CallA a, List<Callable> b) { b.add(a); }
  void m161(Sb_CallA a, List<Queueable> b) { b.add(a); }
  void m162(Sb_CallA a, List<Database.AllowsCallouts> b) { b.add(a); }
  void m163(Sb_CallA a, List<Schedulable> b) { b.add(a); }
  void m164(Sb_CallA a, List<Comparable> b) { b.add(a); }
  void m165(Sb_CallA a, List<Database.Batchable<SObject>> b) { b.add(a); }
  void m166(Sb_CallA a, List<Sb_P> b) { b.add(a); }
  void m167(Sb_CallA a, List<Object> b) { b.add(a); }
  void m168(Sb_QueueA a, List<Queueable> b) { b.add(a); }
  void m169(Comparable a, List<Schedulable> b) { b.add(a); }
  void m170(Comparable a, List<Database.Batchable<Account>> b) { b.add(a); }
  void m171(Comparable a, List<Database.Batchable<SObject>> b) { b.add(a); }
  void m172(Comparable a, List<Database.Batchable<String>> b) { b.add(a); }
  void m173(Comparable a, List<HttpCalloutMock> b) { b.add(a); }
  void m174(Comparable a, List<Iterator<Sb_R>> b) { b.add(a); }
  void m175(List<Sb_P> a) { List<Sb_P> b = a; }
  void m176(List<Sb_P> a) { Set<Sb_P> b = a; }
  void m177(List<Sb_P> a) { Iterable<Sb_P> b = a; }
  void m178(List<Sb_P> a) { Iterator<Sb_P> b = a; }
  void m179(Set<Sb_P> a) { List<Sb_P> b = a; }
  void m180(Set<Sb_P> a) { Set<Sb_P> b = a; }
  void m181(Set<Sb_P> a) { Iterator<Sb_P> b = a; }
  void m182(Iterable<Sb_P> a) { List<Sb_P> b = a; }
  void m183(Iterable<Sb_P> a) { Set<Sb_P> b = a; }
  void m184(Iterable<Sb_P> a) { Iterator<Sb_P> b = a; }
  void m185(Iterator<Sb_P> a) { List<Sb_P> b = a; }
  void m186(Iterator<Sb_P> a) { Iterable<Sb_P> b = a; }
  void m187(List<Sb_P> a) { List<Sb_C> b = a; }
  void m188(List<Sb_P> a) { Set<Sb_C> b = a; }
  void m189(List<Sb_P> a) { Iterable<Sb_C> b = a; }
  void m190(List<Sb_P> a) { Iterator<Sb_C> b = a; }
  void m191(Set<Sb_P> a) { List<Sb_C> b = a; }
  void m192(Set<Sb_P> a) { Set<Sb_C> b = a; }
  void m193(Set<Sb_P> a) { Iterable<Sb_C> b = a; }
  void m194(Iterable<Sb_P> a) { List<Sb_C> b = a; }
  void m195(Iterable<Sb_P> a) { Set<Sb_C> b = a; }
  void m196(Iterable<Sb_P> a) { Iterable<Sb_C> b = a; }
  void m197(Iterable<Sb_P> a) { Iterator<Sb_C> b = a; }
  void m198(Iterator<Sb_P> a) { List<Sb_C> b = a; }
  void m199(Iterator<Sb_P> a) { Iterable<Sb_C> b = a; }
  void m200(Iterator<Sb_P> a) { Iterator<Sb_C> b = a; }
  void m201(List<Sb_P> a) { List<Sb_D> b = a; }
  void m202(List<Sb_P> a) { Set<Sb_D> b = a; }
  void m203(Iterable<Sb_P> a) { Iterable<Sb_D> b = a; }
  void m204(Iterable<Sb_P> a) { Iterator<Sb_D> b = a; }
  void m205(List<Sb_P> a) { List<HttpRequest> b = a; }
  void m206(List<Sb_P> a) { Set<HttpRequest> b = a; }
  void m207(List<Sb_P> a) { Iterable<HttpRequest> b = a; }
  void m208(List<Sb_P> a) { Iterator<HttpRequest> b = a; }
  void m209(Set<Sb_P> a) { List<HttpRequest> b = a; }
  void m210(Set<Sb_P> a) { Set<HttpRequest> b = a; }
  void m211(Set<Sb_P> a) { Iterable<HttpRequest> b = a; }
  void m212(Iterable<Sb_P> a) { List<HttpRequest> b = a; }
  void m213(Iterable<Sb_P> a) { Set<HttpRequest> b = a; }
  void m214(Iterable<Sb_P> a) { Iterable<HttpRequest> b = a; }
  void m215(Iterable<Sb_P> a) { Iterator<HttpRequest> b = a; }
  void m216(Iterator<Sb_P> a) { List<HttpRequest> b = a; }
  void m217(Iterator<Sb_P> a) { Iterable<HttpRequest> b = a; }
  void m218(Iterator<Sb_P> a) { Iterator<HttpRequest> b = a; }
  void m219(List<Sb_P> a) { List<List<Sb_P>> b = a; }
  void m220(List<Sb_P> a) { Set<List<Sb_P>> b = a; }
  void m221(List<Sb_P> a) { Iterable<List<Sb_P>> b = a; }
  void m222(List<Sb_P> a) { Iterator<List<Sb_P>> b = a; }
  void m223(List<Sb_C> a) { Set<Sb_C> b = a; }
  void m224(List<Sb_C> a) { Iterator<Sb_C> b = a; }
  void m225(Iterable<Sb_C> a) { Iterator<Sb_C> b = a; }
  void m226(List<Sb_C> a) { List<HttpRequest> b = a; }
  void m227(List<Sb_C> a) { Set<HttpRequest> b = a; }
  void m228(Iterable<Sb_C> a) { Iterable<HttpRequest> b = a; }
  void m229(Iterable<Sb_C> a) { Iterator<HttpRequest> b = a; }
  void m230(List<Sb_C> a) { List<List<Sb_C>> b = a; }
  void m231(List<Sb_C> a) { Set<List<Sb_C>> b = a; }
  void m232(List<Sb_C> a) { Iterable<List<Sb_C>> b = a; }
  void m233(List<String> a) { List<List<String>> b = a; }
  void m234(List<String> a) { Set<List<String>> b = a; }
  void m235(List<HttpRequest> a) { List<Sb_P> b = a; }
  void m236(List<HttpRequest> a) { Set<Sb_P> b = a; }
  void m237(List<HttpRequest> a) { Iterable<Sb_P> b = a; }
  void m238(List<HttpRequest> a) { Iterator<Sb_P> b = a; }
  void m239(Set<HttpRequest> a) { List<Sb_P> b = a; }
  void m240(Set<HttpRequest> a) { Set<Sb_P> b = a; }
  void m241(Set<HttpRequest> a) { Iterable<Sb_P> b = a; }
  void m242(Iterable<HttpRequest> a) { List<Sb_P> b = a; }
  void m243(Iterable<HttpRequest> a) { Set<Sb_P> b = a; }
  void m244(Iterable<HttpRequest> a) { Iterable<Sb_P> b = a; }
  void m245(Iterable<HttpRequest> a) { Iterator<Sb_P> b = a; }
  void m246(Iterator<HttpRequest> a) { List<Sb_P> b = a; }
  void m247(Iterator<HttpRequest> a) { Iterable<Sb_P> b = a; }
  void m248(Iterator<HttpRequest> a) { Iterator<Sb_P> b = a; }
  void m249(List<HttpRequest> a) { List<Sb_C> b = a; }
  void m250(List<HttpRequest> a) { Set<Sb_C> b = a; }
  void m251(Iterable<HttpRequest> a) { Iterable<Sb_C> b = a; }
  void m252(Iterable<HttpRequest> a) { Iterator<Sb_C> b = a; }
  void m253(List<HttpRequest> a) { Set<HttpRequest> b = a; }
  void m254(List<HttpRequest> a) { Iterator<HttpRequest> b = a; }
  void m255(Set<HttpRequest> a) { List<HttpRequest> b = a; }
  void m256(Set<HttpRequest> a) { Iterator<HttpRequest> b = a; }
  void m257(Iterable<HttpRequest> a) { List<HttpRequest> b = a; }
  void m258(Iterable<HttpRequest> a) { Set<HttpRequest> b = a; }
  void m259(Iterable<HttpRequest> a) { Iterator<HttpRequest> b = a; }
  void m260(Iterator<HttpRequest> a) { List<HttpRequest> b = a; }
  void m261(Iterator<HttpRequest> a) { Iterable<HttpRequest> b = a; }
  void m262(List<List<Sb_C>> a) { List<Sb_C> b = a; }
  void m263(Set<List<Sb_C>> a) { List<Sb_C> b = a; }
  void m264(Iterable<List<Sb_C>> a) { List<Sb_C> b = a; }
  void m265(Iterator<List<Sb_C>> a) { List<Sb_C> b = a; }
  void m266(List<List<Sb_P>> a) { List<Sb_P> b = a; }
  void m267(Iterable<List<Sb_P>> a) { List<Sb_P> b = a; }
  void m268(List<Comparable> a) { Set<Comparable> b = a; }
  void m269(List<Comparable> a) { Iterator<Comparable> b = a; }
  void m270(Iterable<Comparable> a) { Iterator<Comparable> b = a; }
  void m271(List<Comparable> a) { List<LoggingLevel> b = a; }
  void m272(List<Comparable> a) { Set<LoggingLevel> b = a; }
  void m273(List<Comparable> a) { Iterable<LoggingLevel> b = a; }
  void m274(List<Comparable> a) { Iterator<LoggingLevel> b = a; }
  void m275(Set<Comparable> a) { List<LoggingLevel> b = a; }
  void m276(Set<Comparable> a) { Set<LoggingLevel> b = a; }
  void m277(Set<Comparable> a) { Iterable<LoggingLevel> b = a; }
  void m278(Iterable<Comparable> a) { List<LoggingLevel> b = a; }
  void m279(Iterable<Comparable> a) { Set<LoggingLevel> b = a; }
  void m280(Iterable<Comparable> a) { Iterable<LoggingLevel> b = a; }
  void m281(Iterable<Comparable> a) { Iterator<LoggingLevel> b = a; }
  void m282(Iterator<Comparable> a) { List<LoggingLevel> b = a; }
  void m283(Iterator<Comparable> a) { Iterable<LoggingLevel> b = a; }
  void m284(Iterator<Comparable> a) { Iterator<LoggingLevel> b = a; }
  void m285(List<Comparable> a) { List<DmlException> b = a; }
  void m286(List<Comparable> a) { Set<DmlException> b = a; }
  void m287(Iterable<Comparable> a) { Iterable<DmlException> b = a; }
  void m288(Iterable<Comparable> a) { Iterator<DmlException> b = a; }
  void m289(Map<String, Sb_P> a) { Map<String, Sb_P> b = a; }
  void m290(Map<String, Sb_P> a) { Map<String, Sb_C> b = a; }
  void m291(Map<String, Sb_P> a) { Map<String, Sb_D> b = a; }
  void m292(Map<String, Sb_P> a) { Map<String, Sb_I> b = a; }
  void m293(Map<String, Sb_P> a) { Map<String, Object> b = a; }
  void m294(Map<String, Sb_P> a) { Map<String, String> b = a; }
  void m295(Map<String, Sb_P> a) { Map<String, HttpRequest> b = a; }
  void m296(Map<String, Sb_C> a) { Map<String, Sb_P> b = a; }
  void m297(Map<String, Sb_C> a) { Map<String, String> b = a; }
  void m298(Map<String, Sb_C> a) { Map<String, HttpRequest> b = a; }
  void m299(Map<String, Sb_D> a) { Map<String, String> b = a; }
  void m300(Map<String, Sb_D> a) { Map<String, HttpRequest> b = a; }
  void m301(Map<String, String> a) { Map<String, Sb_P> b = a; }
  void m302(Map<String, String> a) { Map<String, Sb_C> b = a; }
  void m303(Map<String, String> a) { Map<String, Sb_D> b = a; }
  void m304(Map<String, String> a) { Map<String, HttpRequest> b = a; }
  void m305(Map<String, HttpRequest> a) { Map<String, Sb_P> b = a; }
  void m306(Map<String, HttpRequest> a) { Map<String, Sb_C> b = a; }
  void m307(Map<String, HttpRequest> a) { Map<String, Sb_D> b = a; }
  void m308(Map<String, HttpRequest> a) { Map<String, String> b = a; }
  void m309(Map<String, Sb_Q> a) { Map<String, Map<String, Sb_Q>> b = a; }
  void m310(Map<String, Sb_R> a) { Map<String, Map<String, Sb_R>> b = a; }
  void m311(Map<String, Comparable> a) { Map<String, LoggingLevel> b = a; }
  void m312(Map<String, Comparable> a) { Map<String, DmlException> b = a; }
  void m313(Map<String, Comparable> a) { Map<String, Type> b = a; }
  void m314(Map<String, Map<String, Sb_R>> a) { Map<String, Sb_R> b = a; }
  void m315(Map<String, Map<String, Sb_Q>> a) { Map<String, Sb_Q> b = a; }
  void m316(Map<Sb_P, String> a) { Map<Sb_P, String> b = a; }
  void m317(Map<Sb_P, String> a) { Map<Sb_C, String> b = a; }
  void m318(Map<Sb_P, String> a) { Map<Sb_D, String> b = a; }
  void m319(Map<Sb_P, String> a) { Map<Sb_I, String> b = a; }
  void m320(Map<Sb_P, String> a) { Map<String, String> b = a; }
  void m321(Map<Sb_P, String> a) { Map<HttpRequest, String> b = a; }
  void m322(Map<Sb_C, String> a) { Map<Sb_C, String> b = a; }
  void m323(Map<Sb_C, String> a) { Map<String, String> b = a; }
  void m324(Map<Sb_C, String> a) { Map<HttpRequest, String> b = a; }
  void m325(Map<Sb_D, String> a) { Map<Sb_D, String> b = a; }
  void m326(Map<Sb_D, String> a) { Map<String, String> b = a; }
  void m327(Map<Sb_D, String> a) { Map<HttpRequest, String> b = a; }
  void m328(Map<String, String> a) { Map<Sb_P, String> b = a; }
  void m329(Map<String, String> a) { Map<Sb_C, String> b = a; }
  void m330(Map<String, String> a) { Map<Sb_D, String> b = a; }
  void m331(Map<String, String> a) { Map<HttpRequest, String> b = a; }
  void m332(Map<HttpRequest, String> a) { Map<Sb_P, String> b = a; }
  void m333(Map<HttpRequest, String> a) { Map<Sb_C, String> b = a; }
  void m334(Map<HttpRequest, String> a) { Map<Sb_D, String> b = a; }
  void m335(Map<HttpRequest, String> a) { Map<String, String> b = a; }
  void m336(Map<Comparable, String> a) { Map<LoggingLevel, String> b = a; }
  void m337(Map<Comparable, String> a) { Map<DmlException, String> b = a; }
  void m338(Map<Comparable, String> a) { Map<Type, String> b = a; }
  void m339(Map<String, Sb_P> a) { Map<Id, Sb_P> b = a; }
  void m340(Map<String, Sb_P> a) { Map<Id, Sb_C> b = a; }
  void m341(Map<String, Sb_P> a) { Map<Id, Sb_Q> b = a; }
  void m342(Map<String, Sb_P> a) { Map<Id, Object> b = a; }
  void m343(Map<String, Sb_C> a) { Map<Id, Sb_C> b = a; }
  void m344(Map<String, Sb_Q> a) { Map<Id, Sb_Q> b = a; }
  void m345(Map<String, Sb_P> a) { Map<Sb_P, Sb_P> b = a; }
  void m346(Map<String, Sb_P> a) { Map<Sb_P, Sb_C> b = a; }
  void m347(Map<String, Sb_P> a) { Map<Sb_P, Sb_Q> b = a; }
  void m348(Map<String, Sb_P> a) { Map<Sb_P, Object> b = a; }
  void m349(Map<String, Sb_C> a) { Map<Sb_P, Sb_P> b = a; }
  void m350(Map<String, Sb_Q> a) { Map<Sb_P, Sb_P> b = a; }
  void m351(Map<String, Object> a) { Map<Sb_P, Sb_P> b = a; }
  void m352(Map<String, Sb_C> a) { Map<Sb_C, Sb_C> b = a; }
  void m353(Map<Id, Sb_P> a) { Map<Id, Sb_P> b = a; }
  void m354(Map<Id, Sb_P> a) { Map<Id, Sb_C> b = a; }
  void m355(Map<Id, Sb_P> a) { Map<Id, Sb_Q> b = a; }
  void m356(Map<Id, Sb_P> a) { Map<Id, Object> b = a; }
  void m357(Map<Id, Sb_C> a) { Map<Id, Sb_P> b = a; }
  void m358(Map<Id, Sb_C> a) { Map<Id, Sb_Q> b = a; }
  void m359(Map<Id, Sb_P> a) { Map<Sb_P, Sb_P> b = a; }
  void m360(Map<Sb_P, Sb_P> a) { Map<String, Sb_P> b = a; }
  void m361(Map<Sb_P, Sb_P> a) { Map<String, Sb_C> b = a; }
  void m362(Map<Sb_P, Sb_P> a) { Map<String, Sb_Q> b = a; }
  void m363(Map<Sb_P, Sb_P> a) { Map<String, Object> b = a; }
  void m364(Map<Sb_P, Sb_C> a) { Map<String, Sb_P> b = a; }
  void m365(Map<Sb_P, Sb_Q> a) { Map<String, Sb_P> b = a; }
  void m366(Map<Sb_P, Object> a) { Map<String, Sb_P> b = a; }
  void m367(Map<Sb_P, Sb_P> a) { Map<Id, Sb_P> b = a; }
  void m368(Map<Sb_P, Sb_P> a) { Map<Sb_P, Sb_C> b = a; }
  void m369(Map<Sb_P, Sb_P> a) { Map<Sb_P, Sb_Q> b = a; }
  void m370(Map<Sb_P, Sb_Q> a) { Map<Sb_P, Sb_P> b = a; }
  void m371(Map<Sb_P, Object> a) { Map<Sb_P, Sb_P> b = a; }
  void m372(Map<Sb_P, Sb_P> a) { Map<Sb_C, Sb_P> b = a; }
  void m373(Map<Sb_P, Sb_P> a) { Map<Sb_C, Sb_C> b = a; }
  void m374(Map<Sb_P, Sb_C> a) { Map<Sb_C, Sb_P> b = a; }
  void m375(Map<Sb_C, Sb_P> a) { Map<Sb_P, Sb_C> b = a; }
  void m376(Map<Sb_C, Sb_C> a) { Map<Sb_P, Sb_P> b = a; }
  void m377(Map<Sb_C, Sb_P> a) { Map<Sb_C, Sb_C> b = a; }
  void m378(Map<Sb_C, Sb_C> a) { Map<Sb_C, Sb_Q> b = a; }
  void m379(Map<Sb_Q, Sb_Q> a) { Map<Sb_J, Sb_J> b = a; }
  void m380(Map<Sb_Q, Sb_J> a) { Map<Sb_J, Sb_Q> b = a; }
  void m381(List<List<Sb_P>> a) { List<List<Sb_D>> b = a; }
  void m382(Set<List<Sb_P>> a) { Set<List<Sb_D>> b = a; }
  void m383(Iterable<List<Sb_P>> a) { Iterable<List<Sb_D>> b = a; }
  void m384(Iterator<List<Sb_P>> a) { Iterator<List<Sb_D>> b = a; }
  void m385(List<List<Sb_P>> a) { List<List<Sb_I>> b = a; }
  void m386(Set<List<Sb_P>> a) { Set<List<Sb_I>> b = a; }
  void m387(Iterable<List<Sb_P>> a) { Iterable<List<Sb_I>> b = a; }
  void m388(List<List<Sb_P>> a) { List<List<Sb_H>> b = a; }
  void m389(Set<List<Sb_P>> a) { Set<List<Sb_H>> b = a; }
  void m390(List<List<Sb_P>> a) { List<List<Object>> b = a; }
  void m391(Iterable<List<Sb_P>> a) { Iterable<List<Object>> b = a; }
  void m392(List<List<Sb_P>> a) { List<List<HttpRequest>> b = a; }
  void m393(Set<List<Sb_P>> a) { Set<List<HttpRequest>> b = a; }
  void m394(Iterable<List<Sb_P>> a) { Iterable<List<HttpRequest>> b = a; }
  void m395(Iterator<List<Sb_P>> a) { Iterator<List<HttpRequest>> b = a; }
  void m396(List<List<Sb_P>> a) { List<List<List<Sb_P>>> b = a; }
  void m397(Set<List<Sb_P>> a) { Set<List<List<Sb_P>>> b = a; }
  void m398(Iterable<List<Sb_P>> a) { Iterable<List<List<Sb_P>>> b = a; }
  void m399(Iterator<List<Sb_P>> a) { Iterator<List<List<Sb_P>>> b = a; }
  void m400(List<List<Sb_C>> a) { List<List<Sb_I>> b = a; }
  void m401(List<List<Sb_C>> a) { List<List<HttpRequest>> b = a; }
  void m402(Set<List<Sb_C>> a) { Set<List<HttpRequest>> b = a; }
  void m403(Iterable<List<Sb_C>> a) { Iterable<List<HttpRequest>> b = a; }
  void m404(List<List<Sb_C>> a) { List<List<List<Sb_C>>> b = a; }
  void m405(Set<List<Sb_C>> a) { Set<List<List<Sb_C>>> b = a; }
  void m406(Iterable<List<Sb_C>> a) { Iterable<List<List<Sb_C>>> b = a; }
  void m407(List<List<Sb_D>> a) { List<List<HttpRequest>> b = a; }
  void m408(Set<List<Sb_D>> a) { Set<List<HttpRequest>> b = a; }
  void m409(List<List<String>> a) { List<List<List<String>>> b = a; }
  void m410(Set<List<String>> a) { Set<List<List<String>>> b = a; }
  void m411(List<List<HttpRequest>> a) { List<List<Sb_P>> b = a; }
  void m412(Set<List<HttpRequest>> a) { Set<List<Sb_P>> b = a; }
  void m413(Iterable<List<HttpRequest>> a) { Iterable<List<Sb_P>> b = a; }
  void m414(Iterator<List<HttpRequest>> a) { Iterator<List<Sb_P>> b = a; }
  void m415(List<List<HttpRequest>> a) { List<List<Sb_C>> b = a; }
  void m416(Set<List<HttpRequest>> a) { Set<List<Sb_C>> b = a; }
  void m417(Iterable<List<HttpRequest>> a) { Iterable<List<Sb_C>> b = a; }
  void m418(List<List<HttpRequest>> a) { List<List<Sb_D>> b = a; }
  void m419(Set<List<HttpRequest>> a) { Set<List<Sb_D>> b = a; }
  void m420(List<List<List<Sb_C>>> a) { List<List<Sb_C>> b = a; }
  void m421(Set<List<List<Sb_C>>> a) { Set<List<Sb_C>> b = a; }
  void m422(Iterable<List<List<Sb_C>>> a) { Iterable<List<Sb_C>> b = a; }
  void m423(Iterator<List<List<Sb_C>>> a) { Iterator<List<Sb_C>> b = a; }
  void m424(List<List<List<Sb_P>>> a) { List<List<Sb_P>> b = a; }
  void m425(Set<List<List<Sb_P>>> a) { Set<List<Sb_P>> b = a; }
  void m426(Iterable<List<List<Sb_P>>> a) { Iterable<List<Sb_P>> b = a; }
  void m427(List<List<List<String>>> a) { List<List<String>> b = a; }
  void m428(Set<List<List<String>>> a) { Set<List<String>> b = a; }
  void m429(List<List<Comparable>> a) { List<List<LoggingLevel>> b = a; }
  void m430(Set<List<Comparable>> a) { Set<List<LoggingLevel>> b = a; }
  void m431(Iterable<List<Comparable>> a) { Iterable<List<LoggingLevel>> b = a; }
  void m432(Iterator<List<Comparable>> a) { Iterator<List<LoggingLevel>> b = a; }
  void m433(List<List<Comparable>> a) { List<List<DmlException>> b = a; }
  void m434(Set<List<Comparable>> a) { Set<List<DmlException>> b = a; }
  void m435(Iterable<List<Comparable>> a) { Iterable<List<DmlException>> b = a; }
  void m436(List<List<Comparable>> a) { List<List<Type>> b = a; }
  void m437(Set<List<Comparable>> a) { Set<List<Type>> b = a; }
  void m438(List<Set<Sb_P>> a) { List<Set<Sb_P>> b = a; }
  void m439(List<Set<Sb_P>> a) { List<Set<Sb_C>> b = a; }
  void m440(List<Set<Sb_P>> a) { List<Set<Sb_D>> b = a; }
  void m441(List<Set<Sb_P>> a) { List<Set<Sb_I>> b = a; }
  void m442(List<Set<Sb_P>> a) { List<Set<HttpRequest>> b = a; }
  void m443(List<Set<Sb_C>> a) { List<Set<Sb_C>> b = a; }
  void m444(List<Set<Sb_C>> a) { List<Set<HttpRequest>> b = a; }
  void m445(List<Set<Sb_D>> a) { List<Set<Sb_D>> b = a; }
  void m446(List<Set<Sb_D>> a) { List<Set<HttpRequest>> b = a; }
  void m447(List<Set<HttpRequest>> a) { List<Set<Sb_P>> b = a; }
  void m448(List<Set<HttpRequest>> a) { List<Set<Sb_C>> b = a; }
  void m449(List<Set<HttpRequest>> a) { List<Set<Sb_D>> b = a; }
  void m450(List<Set<Sb_Q>> a) { List<Set<Set<Sb_Q>>> b = a; }
  void m451(List<Set<Sb_R>> a) { List<Set<Set<Sb_R>>> b = a; }
  void m452(List<Set<Comparable>> a) { List<Set<LoggingLevel>> b = a; }
  void m453(List<Set<Comparable>> a) { List<Set<DmlException>> b = a; }
  void m454(List<Set<Comparable>> a) { List<Set<Type>> b = a; }
  void m455(List<Set<Set<Sb_R>>> a) { List<Set<Sb_R>> b = a; }
  void m456(List<Set<Set<Sb_Q>>> a) { List<Set<Sb_Q>> b = a; }
  void m457(List<Map<String, Sb_P>> a) { List<Map<String, Sb_P>> b = a; }
  void m458(List<Map<String, Sb_P>> a) { List<Map<String, Sb_C>> b = a; }
  void m459(List<Map<String, Sb_P>> a) { List<Map<String, Sb_D>> b = a; }
  void m460(List<Map<String, Sb_P>> a) { List<Map<String, Sb_I>> b = a; }
  void m461(List<Map<String, Sb_P>> a) { List<Map<String, Object>> b = a; }
  void m462(List<Map<String, Sb_P>> a) { List<Map<String, String>> b = a; }
  void m463(List<Map<String, Sb_P>> a) { List<Map<String, HttpRequest>> b = a; }
  void m464(List<Map<String, Sb_C>> a) { List<Map<String, Sb_P>> b = a; }
  void m465(List<Map<String, Sb_C>> a) { List<Map<String, String>> b = a; }
  void m466(List<Map<String, Sb_C>> a) { List<Map<String, HttpRequest>> b = a; }
  void m467(List<Map<String, Sb_D>> a) { List<Map<String, String>> b = a; }
  void m468(List<Map<String, Sb_D>> a) { List<Map<String, HttpRequest>> b = a; }
  void m469(List<Map<String, String>> a) { List<Map<String, Sb_P>> b = a; }
  void m470(List<Map<String, String>> a) { List<Map<String, Sb_C>> b = a; }
  void m471(List<Map<String, String>> a) { List<Map<String, Sb_D>> b = a; }
  void m472(List<Map<String, String>> a) { List<Map<String, HttpRequest>> b = a; }
  void m473(List<Map<String, HttpRequest>> a) { List<Map<String, Sb_P>> b = a; }
  void m474(List<Map<String, HttpRequest>> a) { List<Map<String, Sb_C>> b = a; }
  void m475(List<Map<String, HttpRequest>> a) { List<Map<String, Sb_D>> b = a; }
  void m476(List<Map<String, HttpRequest>> a) { List<Map<String, String>> b = a; }
  void m477(List<Map<String, Sb_Q>> a) { List<Map<String, Map<String, Sb_Q>>> b = a; }
  void m478(List<Map<String, Sb_R>> a) { List<Map<String, Map<String, Sb_R>>> b = a; }
  void m479(List<Map<String, Comparable>> a) { List<Map<String, LoggingLevel>> b = a; }
  void m480(List<Map<String, Comparable>> a) { List<Map<String, DmlException>> b = a; }
  void m481(List<Map<String, Comparable>> a) { List<Map<String, Type>> b = a; }
  void m482(List<Map<String, Map<String, Sb_R>>> a) { List<Map<String, Sb_R>> b = a; }
  void m483(List<Map<String, Map<String, Sb_Q>>> a) { List<Map<String, Sb_Q>> b = a; }
  void m484(Map<String, List<Sb_P>> a) { Map<String, List<Sb_D>> b = a; }
  void m485(Map<String, List<Sb_P>> a) { Map<String, List<Sb_I>> b = a; }
  void m486(Map<String, List<Sb_P>> a) { Map<String, List<Sb_H>> b = a; }
  void m487(Map<String, List<Sb_P>> a) { Map<String, List<Object>> b = a; }
  void m488(Map<String, List<Sb_P>> a) { Map<String, List<HttpRequest>> b = a; }
  void m489(Map<String, List<Sb_P>> a) { Map<String, List<List<Sb_P>>> b = a; }
  void m490(Map<String, List<Sb_C>> a) { Map<String, List<Sb_I>> b = a; }
  void m491(Map<String, List<Sb_C>> a) { Map<String, List<Object>> b = a; }
  void m492(Map<String, List<Sb_C>> a) { Map<String, List<HttpRequest>> b = a; }
  void m493(Map<String, List<Sb_C>> a) { Map<String, List<List<Sb_C>>> b = a; }
  void m494(Map<String, List<Sb_D>> a) { Map<String, List<String>> b = a; }
  void m495(Map<String, List<Sb_D>> a) { Map<String, List<HttpRequest>> b = a; }
  void m496(Map<String, List<Sb_I>> a) { Map<String, List<String>> b = a; }
  void m497(Map<String, List<Sb_H>> a) { Map<String, List<String>> b = a; }
  void m498(Map<String, List<String>> a) { Map<String, List<Sb_D>> b = a; }
  void m499(Map<String, List<String>> a) { Map<String, List<Sb_I>> b = a; }
  void m500(Map<String, List<String>> a) { Map<String, List<Sb_H>> b = a; }
  void m501(Map<String, List<String>> a) { Map<String, List<HttpRequest>> b = a; }
  void m502(Map<String, List<String>> a) { Map<String, List<List<String>>> b = a; }
  void m503(Map<String, List<HttpRequest>> a) { Map<String, List<Sb_P>> b = a; }
  void m504(Map<String, List<HttpRequest>> a) { Map<String, List<Sb_C>> b = a; }
  void m505(Map<String, List<HttpRequest>> a) { Map<String, List<Sb_D>> b = a; }
  void m506(Map<String, List<HttpRequest>> a) { Map<String, List<String>> b = a; }
  void m507(Map<String, List<List<Sb_C>>> a) { Map<String, List<Sb_C>> b = a; }
  void m508(Map<String, List<List<Sb_P>>> a) { Map<String, List<Sb_P>> b = a; }
  void m509(Map<String, List<List<String>>> a) { Map<String, List<String>> b = a; }
  void m510(Map<String, List<Comparable>> a) { Map<String, List<LoggingLevel>> b = a; }
  void m511(Map<String, List<Comparable>> a) { Map<String, List<DmlException>> b = a; }
  void m512(Map<String, List<Comparable>> a) { Map<String, List<Type>> b = a; }
  void m513(String[] a) { Sb_P[] b = a; }
  void m514(String[] a) { Sb_C[] b = a; }
  void m515(String[] a) { Sb_Q[] b = a; }
  void m516(String[] a) { Object[] b = a; }
  void m517(Id[] a) { Object[] b = a; }
  void m518(Sb_P[] a) { Sb_P[] b = a; }
  void m519() { List<Sb_P> b = new List<Sb_P>(); }
  void m520() { List<Sb_C> b = new List<Sb_P>(); }
  void m521() { List<Sb_D> b = new List<Sb_P>(); }
  void m522() { List<Sb_I> b = new List<Sb_P>(); }
  void m523() { List<Object> b = new List<Sb_P>(); }
  void m524() { List<HttpRequest> b = new List<Sb_P>(); }
  void m525() { List<List<Sb_P>> b = new List<Sb_P>(); }
  void m526() { List<Sb_P> b = new List<Sb_C>(); }
  void m527() { List<HttpRequest> b = new List<Sb_C>(); }
  void m528() { List<List<Sb_C>> b = new List<Sb_C>(); }
  void m529() { List<HttpRequest> b = new List<Sb_D>(); }
  void m530() { List<List<String>> b = new List<String>(); }
  void m531() { List<Sb_P> b = new List<HttpRequest>(); }
  void m532() { List<Sb_C> b = new List<HttpRequest>(); }
  void m533() { List<Sb_D> b = new List<HttpRequest>(); }
  void m534() { List<Sb_C> b = new List<List<Sb_C>>(); }
  void m535() { List<Sb_P> b = new List<List<Sb_P>>(); }
  void m536() { List<String> b = new List<List<String>>(); }
  void m537() { List<LoggingLevel> b = new List<Comparable>(); }
  void m538() { List<DmlException> b = new List<Comparable>(); }
  void m539() { List<Type> b = new List<Comparable>(); }
  void m540(List<Sb_P> a, List<Sb_P> b) { b.addAll(a); }
  void m541(List<Sb_P> a, List<Sb_C> b) { b.addAll(a); }
  void m542(List<Sb_P> a, List<Sb_D> b) { b.addAll(a); }
  void m543(List<Sb_P> a, List<Sb_I> b) { b.addAll(a); }
  void m544(List<Sb_P> a, List<Object> b) { b.addAll(a); }
  void m545(List<Sb_P> a, List<HttpRequest> b) { b.addAll(a); }
  void m546(List<Sb_P> a, List<List<Sb_P>> b) { b.addAll(a); }
  void m547(List<Sb_C> a, List<Sb_P> b) { b.addAll(a); }
  void m548(List<Sb_C> a, List<HttpRequest> b) { b.addAll(a); }
  void m549(List<Sb_C> a, List<List<Sb_C>> b) { b.addAll(a); }
  void m550(List<Sb_D> a, List<HttpRequest> b) { b.addAll(a); }
  void m551(List<SObject> a, List<Account> b) { b.addAll(a); }
  void m552(List<String> a, List<List<String>> b) { b.addAll(a); }
  void m553(List<HttpRequest> a, List<Sb_P> b) { b.addAll(a); }
  void m554(List<HttpRequest> a, List<Sb_C> b) { b.addAll(a); }
  void m555(List<HttpRequest> a, List<Sb_D> b) { b.addAll(a); }
  void m556(List<List<Sb_C>> a, List<Sb_C> b) { b.addAll(a); }
  void m557(List<List<Sb_P>> a, List<Sb_P> b) { b.addAll(a); }
  void m558(List<List<String>> a, List<String> b) { b.addAll(a); }
  void m559(List<Comparable> a, List<LoggingLevel> b) { b.addAll(a); }
  void m560(List<Comparable> a, List<DmlException> b) { b.addAll(a); }
  void m561(List<Comparable> a, List<Type> b) { b.addAll(a); }
  void m562(List<SObject> a, List<Contact> b) { b.addAll(a); }
  void m563(List<Sb_P> a, List<Sb_P> b) { b = a; }
  void m564(List<Sb_P> a, List<Sb_C> b) { b = a; }
  void m565(List<Sb_P> a, List<Sb_I> b) { b = a; }
  void m566(List<Sb_P> a, List<Sb_Q> b) { b = a; }
  void m567(List<Sb_P> a, List<Object> b) { b = a; }
  void m568(List<Sb_P> a, Iterable<Sb_P> b) { b = a; }
  void m569(List<Sb_I> a, Iterable<Sb_P> b) { b = a; }
  void m570(List<Sb_Q> a, Iterable<Sb_P> b) { b = a; }
  void m571(List<Object> a, Iterable<Sb_P> b) { b = a; }
  void m572(Iterable<Sb_P> a, List<Sb_P> b) { b = a; }
  void m573(Iterable<Sb_P> a, List<Sb_C> b) { b = a; }
  void m574(Iterable<Sb_P> a, List<Sb_I> b) { b = a; }
  List<Sb_P> m575(List<Sb_P> a) { return a; }
  List<Sb_C> m576(List<Sb_P> a) { return a; }
  List<Sb_I> m577(List<Sb_P> a) { return a; }
  List<Sb_Q> m578(List<Sb_P> a) { return a; }
  List<Object> m579(List<Sb_P> a) { return a; }
  Iterable<Sb_P> m580(List<Sb_P> a) { return a; }
  Iterable<Sb_P> m581(List<Sb_I> a) { return a; }
  Iterable<Sb_P> m582(List<Sb_Q> a) { return a; }
  Iterable<Sb_P> m583(List<Object> a) { return a; }
  List<Sb_P> m584(Iterable<Sb_P> a) { return a; }
  List<Sb_C> m585(Iterable<Sb_P> a) { return a; }
  List<Sb_I> m586(Iterable<Sb_P> a) { return a; }
  void m587(List<Sb_P> a, Boolean c) { List<Sb_P> b = c ? a : null; }
  void m588(List<Sb_P> a, Boolean c) { List<Sb_C> b = c ? a : null; }
  void m589(List<Sb_P> a, Boolean c) { List<Sb_I> b = c ? a : null; }
  void m590(List<Sb_P> a, Boolean c) { List<Sb_Q> b = c ? a : null; }
  void m591(List<Sb_P> a, Boolean c) { List<Object> b = c ? a : null; }
  void m592(List<Sb_P> a, Boolean c) { Iterable<Sb_P> b = c ? a : null; }
  void m593(List<Sb_I> a, Boolean c) { Iterable<Sb_P> b = c ? a : null; }
  void m594(List<Sb_Q> a, Boolean c) { Iterable<Sb_P> b = c ? a : null; }
  void m595(List<Object> a, Boolean c) { Iterable<Sb_P> b = c ? a : null; }
  void m596(Iterable<Sb_P> a, Boolean c) { List<Sb_P> b = c ? a : null; }
  void m597(Iterable<Sb_P> a, Boolean c) { List<Sb_C> b = c ? a : null; }
  void m598(Iterable<Sb_P> a, Boolean c) { List<Sb_I> b = c ? a : null; }
  void m599(List<Sb_P> a, List<List<Sb_P>> b) { b[0] = a; }
  void m600(List<Sb_P> a, List<List<Sb_C>> b) { b[0] = a; }
  void m601(List<Sb_P> a, List<List<Sb_I>> b) { b[0] = a; }
  void m602(List<Sb_P> a, List<List<Sb_Q>> b) { b[0] = a; }
  void m603(List<Sb_P> a, List<List<Object>> b) { b[0] = a; }
  void m604(List<Sb_P> a, List<Iterable<Sb_P>> b) { b[0] = a; }
  void m605(List<Sb_I> a, List<Iterable<Sb_P>> b) { b[0] = a; }
  void m606(List<Sb_Q> a, List<Iterable<Sb_P>> b) { b[0] = a; }
  void m607(List<Object> a, List<Iterable<Sb_P>> b) { b[0] = a; }
  void m608(Iterable<Sb_P> a, List<List<Sb_P>> b) { b[0] = a; }
  void m609(Iterable<Sb_P> a, List<List<Sb_C>> b) { b[0] = a; }
  void m610(Iterable<Sb_P> a, List<List<Sb_I>> b) { b[0] = a; }
  void m611(List<Sb_P> a, List<List<Sb_P>> b) { b.add(a); }
  void m612(List<Sb_P> a, List<List<Sb_C>> b) { b.add(a); }
  void m613(List<Sb_P> a, List<List<Sb_I>> b) { b.add(a); }
  void m614(List<Sb_P> a, List<List<Sb_Q>> b) { b.add(a); }
  void m615(List<Sb_P> a, List<List<Object>> b) { b.add(a); }
  void m616(List<Sb_P> a, List<Iterable<Sb_P>> b) { b.add(a); }
  void m617(List<Sb_P> a, List<Sb_P> b) { b.add(a); }
  void m618(List<Sb_I> a, List<Iterable<Sb_P>> b) { b.add(a); }
  void m619(List<Sb_Q> a, List<Iterable<Sb_P>> b) { b.add(a); }
  void m620(List<Object> a, List<Iterable<Sb_P>> b) { b.add(a); }
  void m621(Iterable<Sb_P> a, List<List<Sb_P>> b) { b.add(a); }
  void m622(Iterable<Sb_P> a, List<List<Sb_C>> b) { b.add(a); }
  void m623(Iterable<Sb_P> a, List<List<Sb_I>> b) { b.add(a); }
  void m624(List<Sb_R> a, List<Sb_R> b) { b.add(a); }
  void m625(List<List<Sb_R>> a, List<List<Sb_R>> b) { b.add(a); }
  void m626(List<Sb_P> a, Map<String, List<Sb_P>> b) { b.put('a', a); }
  void m627(List<Sb_P> a, Map<String, List<Sb_C>> b) { b.put('a', a); }
  void m628(List<Sb_P> a, Map<String, List<Sb_I>> b) { b.put('a', a); }
  void m629(List<Sb_P> a, Map<String, List<Sb_Q>> b) { b.put('a', a); }
  void m630(List<Sb_P> a, Map<String, List<Object>> b) { b.put('a', a); }
  void m631(List<Sb_P> a, Map<String, Iterable<Sb_P>> b) { b.put('a', a); }
  void m632(List<Sb_I> a, Map<String, Iterable<Sb_P>> b) { b.put('a', a); }
  void m633(List<Sb_Q> a, Map<String, Iterable<Sb_P>> b) { b.put('a', a); }
  void m634(List<Object> a, Map<String, Iterable<Sb_P>> b) { b.put('a', a); }
  void m635(Map<String, Sb_P> a, Map<String, Sb_P> b) { b.put('a', a); }
  void m636(Iterable<Sb_P> a, Map<String, List<Sb_P>> b) { b.put('a', a); }
  void m637(Iterable<Sb_P> a, Map<String, List<Sb_C>> b) { b.put('a', a); }
  void m638(Iterable<Sb_P> a, Map<String, List<Sb_I>> b) { b.put('a', a); }
}
// next class
public class Sb_K304_1 { void take(List<Sb_P> t) {} void go(List<Sb_P> a) { take(a); } }
// next class
public class Sb_K304_2 { void take(List<Sb_C> t) {} void go(List<Sb_P> a) { take(a); } }
// next class
public class Sb_K304_3 { void take(List<Sb_I> t) {} void go(List<Sb_P> a) { take(a); } }
// next class
public class Sb_K304_4 { void take(List<Sb_Q> t) {} void go(List<Sb_P> a) { take(a); } }
// next class
public class Sb_K304_5 { void take(List<Object> t) {} void go(List<Sb_P> a) { take(a); } }
// next class
public class Sb_K304_6 { void take(Iterable<Sb_P> t) {} void go(List<Sb_P> a) { take(a); } }
// next class
public class Sb_K304_7 { void take(List<Sb_P> t) {} void go(Iterable<Sb_P> a) { take(a); } }
// next class
public class Sb_K304_8 { void take(List<Sb_C> t) {} void go(Iterable<Sb_P> a) { take(a); } }
// next class
public class Sb_K304_9 { void take(List<Sb_I> t) {} void go(Iterable<Sb_P> a) { take(a); } }
// next class
public class Sb_K304_10 { public Sb_K304_10(List<Sb_P> t) {} static void go(List<Sb_P> a) { Object o = new Sb_K304_10(a); } }
// next class
public class Sb_K304_11 { public Sb_K304_11(List<Sb_C> t) {} static void go(List<Sb_P> a) { Object o = new Sb_K304_11(a); } }
// next class
public class Sb_K304_12 { public Sb_K304_12(List<Sb_I> t) {} static void go(List<Sb_P> a) { Object o = new Sb_K304_12(a); } }
// next class
public class Sb_K304_13 { public Sb_K304_13(List<Sb_Q> t) {} static void go(List<Sb_P> a) { Object o = new Sb_K304_13(a); } }
// next class
public class Sb_K304_14 { public Sb_K304_14(List<Object> t) {} static void go(List<Sb_P> a) { Object o = new Sb_K304_14(a); } }
// next class
public class Sb_K304_15 { public Sb_K304_15(Iterable<Sb_P> t) {} static void go(List<Sb_P> a) { Object o = new Sb_K304_15(a); } }
// next class
public class Sb_K304_16 { public Sb_K304_16(List<Sb_P> t) {} static void go(Iterable<Sb_P> a) { Object o = new Sb_K304_16(a); } }
// next class
public class Sb_K304_17 { public Sb_K304_17(List<Sb_C> t) {} static void go(Iterable<Sb_P> a) { Object o = new Sb_K304_17(a); } }
// next class
public class Sb_K304_18 { public Sb_K304_18(List<Sb_I> t) {} static void go(Iterable<Sb_P> a) { Object o = new Sb_K304_18(a); } }
// next class
public class Sb_K304_19 { List<Sb_P> f; void go(List<Sb_P> a) { this.f = a; } }
// next class
public class Sb_K304_20 { List<Sb_C> f; void go(List<Sb_P> a) { this.f = a; } }
// next class
public class Sb_K304_21 { List<Sb_I> f; void go(List<Sb_P> a) { this.f = a; } }
// next class
public class Sb_K304_22 { List<Sb_Q> f; void go(List<Sb_P> a) { this.f = a; } }
// next class
public class Sb_K304_23 { List<Object> f; void go(List<Sb_P> a) { this.f = a; } }
// next class
public class Sb_K304_24 { Iterable<Sb_P> f; void go(List<Sb_P> a) { this.f = a; } }
// next class
public class Sb_K304_25 { Iterable<Sb_P> f; void go(List<Sb_I> a) { this.f = a; } }
// next class
public class Sb_K304_26 { Iterable<Sb_P> f; void go(List<Sb_Q> a) { this.f = a; } }
// next class
public class Sb_K304_27 { Iterable<Sb_P> f; void go(List<Object> a) { this.f = a; } }
// next class
public class Sb_K304_28 { List<Sb_P> f; void go(Iterable<Sb_P> a) { this.f = a; } }
// next class
public class Sb_K304_29 { List<Sb_C> f; void go(Iterable<Sb_P> a) { this.f = a; } }
// next class
public class Sb_K304_30 { List<Sb_I> f; void go(Iterable<Sb_P> a) { this.f = a; } }
// next class
public class Sb_K304_31 { static List<Sb_P> a; static List<Sb_P> b = a; }
// next class
public class Sb_K304_32 { static List<Sb_P> a; static List<Sb_C> b = a; }
// next class
public class Sb_K304_33 { static List<Sb_P> a; static List<Sb_I> b = a; }
// next class
public class Sb_K304_34 { static List<Sb_P> a; static List<Sb_Q> b = a; }
// next class
public class Sb_K304_35 { static List<Sb_P> a; static List<Object> b = a; }
// next class
public class Sb_K304_36 { static List<Sb_P> a; static Iterable<Sb_P> b = a; }
// next class
public class Sb_K304_37 { static List<Sb_I> a; static Iterable<Sb_P> b = a; }
// next class
public class Sb_K304_38 { static List<Sb_Q> a; static Iterable<Sb_P> b = a; }
// next class
public class Sb_K304_39 { static List<Object> a; static Iterable<Sb_P> b = a; }
// next class
public class Sb_K304_40 { static Iterable<Sb_P> a; static List<Sb_P> b = a; }
// next class
public class Sb_K304_41 { static Iterable<Sb_P> a; static List<Sb_C> b = a; }
// next class
public class Sb_K304_42 { static Iterable<Sb_P> a; static List<Sb_I> b = a; }
// next class
public class Sb_K304_43 { List<Sb_P> a; List<Sb_P> b { get { return a; } set; } }
// next class
public class Sb_K304_44 { List<Sb_P> a; List<Sb_C> b { get { return a; } set; } }
// next class
public class Sb_K304_45 { List<Sb_P> a; List<Sb_I> b { get { return a; } set; } }
// next class
public class Sb_K304_46 { List<Sb_P> a; List<Sb_Q> b { get { return a; } set; } }
// next class
public class Sb_K304_47 { List<Sb_P> a; List<Object> b { get { return a; } set; } }
// next class
public class Sb_K304_48 { List<Sb_P> a; Iterable<Sb_P> b { get { return a; } set; } }
// next class
public class Sb_K304_49 { List<Sb_I> a; Iterable<Sb_P> b { get { return a; } set; } }
// next class
public class Sb_K304_50 { List<Sb_Q> a; Iterable<Sb_P> b { get { return a; } set; } }
// next class
public class Sb_K304_51 { List<Object> a; Iterable<Sb_P> b { get { return a; } set; } }
// next class
public class Sb_K304_52 { Iterable<Sb_P> a; List<Sb_P> b { get { return a; } set; } }
// next class
public class Sb_K304_53 { Iterable<Sb_P> a; List<Sb_C> b { get { return a; } set; } }
// next class
public class Sb_K304_54 { Iterable<Sb_P> a; List<Sb_I> b { get { return a; } set; } }
// next class
public class Sb_K304_55 { virtual class R {} class S extends R {} void go(List<S> a) { List<R> b = a; } }
// next class
public class Sb_K304_56 { virtual class R {} class S extends R {} void go(Set<S> a) { Set<R> b = a; } }
// next class
public class Sb_K304_57 { virtual class R {} class S extends R {} void go(Iterable<S> a) { Iterable<R> b = a; } }
// next class
public class Sb_K304_58 { virtual class R {} class S extends R {} void go(Iterator<S> a) { Iterator<R> b = a; } }
// next class
public class Sb_K304_59 { class R {} class U {} void go(List<U> a) { List<R> b = a; } }
// next class
public class Sb_K304_60 { class R {} class U {} void go(Set<U> a) { Set<R> b = a; } }
// next class
public class Sb_K304_61 { class R {} class U {} void go(Iterable<U> a) { Iterable<R> b = a; } }
// next class
public class Sb_K304_62 { class R {} class U {} void go(Iterator<U> a) { Iterator<R> b = a; } }
// next class
public class Sb_K304_63 implements Iterable<Sb_P> { public Iterator<Sb_P> iterator() { return null; } void go(Sb_K304_63 a) { Iterable<Sb_P> b = a; } }
// next class
public class Sb_K304_64 implements Iterable<Sb_P> { public Iterator<Sb_P> iterator() { return null; } void go(Sb_K304_64 a) { Iterable<Sb_C> b = a; } }
// next class
public class Sb_K304_65 implements Iterable<Sb_P> { public Iterator<Sb_P> iterator() { return null; } void go(Sb_K304_65 a) { Iterable<Sb_D> b = a; } }
// next class
public class Sb_K304_66 implements Iterable<Sb_P> { public Iterator<Sb_P> iterator() { return null; } void go(Sb_K304_66 a) { Iterable<Sb_I> b = a; } }
// next class
public class Sb_K304_67 implements Iterable<Sb_P> { public Iterator<Sb_P> iterator() { return null; } void go(Sb_K304_67 a) { Iterable<Object> b = a; } }
// next class
public class Sb_K304_68 implements Iterable<Sb_P> { public Iterator<Sb_P> iterator() { return null; } void go(Sb_K304_68 a) { Iterable<HttpRequest> b = a; } }
// next class
public class Sb_K304_69 implements Iterable<Sb_C> { public Iterator<Sb_C> iterator() { return null; } void go(Sb_K304_69 a) { Iterable<Sb_P> b = a; } }
// next class
public class Sb_K304_70 implements Iterable<Sb_C> { public Iterator<Sb_C> iterator() { return null; } void go(Sb_K304_70 a) { Iterable<HttpRequest> b = a; } }
// next class
public class Sb_K304_71 implements Iterable<Sb_D> { public Iterator<Sb_D> iterator() { return null; } void go(Sb_K304_71 a) { Iterable<HttpRequest> b = a; } }
