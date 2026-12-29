// The same calls with null, wider numbers, collections of records and another platform class, and every overload the org lists (scripts/hunt-native-calls.ts --types second).
public class Sb_Nb_Call_0C {
  void m0(Approval.LockResult v) { v.isSuccess(); }
  void m1(Approval.LockResult v, Integer p0) { v.isSuccess(p0); }
  void m2(Approval.LockResult v) { v.getErrors(); }
  void m3(Approval.LockResult v, Integer p0) { v.getErrors(p0); }
  void m4(Approval.LockResult v) { v.getId(); }
  void m5(Approval.LockResult v, Integer p0) { v.getId(p0); }
  void m6(Approval.UnlockResult v) { v.isSuccess(); }
  void m7(Approval.UnlockResult v, Integer p0) { v.isSuccess(p0); }
  void m8(Approval.UnlockResult v) { v.getErrors(); }
  void m9(Approval.UnlockResult v, Integer p0) { v.getErrors(p0); }
  void m10(Approval.UnlockResult v) { v.getId(); }
  void m11(Approval.UnlockResult v, Integer p0) { v.getId(p0); }
  void m12(Approval.ProcessResult v) { v.isSuccess(); }
  void m13(Approval.ProcessResult v, Integer p0) { v.isSuccess(p0); }
  void m14(Approval.ProcessResult v) { v.getErrors(); }
  void m15(Approval.ProcessResult v, Integer p0) { v.getErrors(p0); }
  void m16(Approval.ProcessResult v) { v.getEntityId(); }
  void m17(Approval.ProcessResult v, Integer p0) { v.getEntityId(p0); }
  void m18(Approval.ProcessResult v) { v.getInstanceId(); }
  void m19(Approval.ProcessResult v, Integer p0) { v.getInstanceId(p0); }
  void m20(Approval.ProcessResult v) { v.getInstanceStatus(); }
  void m21(Approval.ProcessResult v, Integer p0) { v.getInstanceStatus(p0); }
  void m22(Approval.ProcessResult v) { v.getNewWorkitemIds(); }
  void m23(Approval.ProcessResult v, Integer p0) { v.getNewWorkitemIds(p0); }
  void m24() { System.Test.startTest(); }
  void m25(Integer p0) { System.Test.startTest(p0); }
  void m26() { System.Test.stopTest(); }
  void m27(Integer p0) { System.Test.stopTest(p0); }
  void m28() { System.Test.isRunningTest(); }
  void m29(Integer p0) { System.Test.isRunningTest(p0); }
  void m30(Queueable p0) { System.enqueueJob(p0); }
  void m31(Queueable p0, Integer p1) { System.enqueueJob(p0, p1); }
  void m32() { System.enqueueJob(); }
  void m33(Queueable p0, AsyncOptions p1, Integer p2) { System.enqueueJob(p0, p1, p2); }
  void m34(Queueable p0) { System.enqueueJob(p0, null); }
  void m35(Queueable p0, Integer p1, Integer p2) { System.enqueueJob(p0, p1, p2); }
  void m36(Finalizer p0) { System.attachFinalizer(p0); }
  void m37(Finalizer p0, Integer p1) { System.attachFinalizer(p0, p1); }
  void m38() { System.attachFinalizer(); }
  void m39(System.Finalizer p0, Integer p1) { System.attachFinalizer(p0, p1); }
  void m40(String p0, String p1, Schedulable p2) { System.schedule(p0, p1, p2); }
  void m41(String p0, String p1, Schedulable p2, Integer p3) { System.schedule(p0, p1, p2, p3); }
  void m42(String p0, String p1) { System.schedule(p0, p1); }
  void m43(Long p0, String p1, Schedulable p2) { System.schedule(p0, p1, p2); }
  void m44(Double p0, String p1, Schedulable p2) { System.schedule(p0, p1, p2); }
  void m45(String p0, String p1, System.Schedulable p2, Integer p3) { System.schedule(p0, p1, p2, p3); }
  void m46(String p1, Integer p2) { System.scheduleBatch(null, p1, p2); }
  void m47(Long p0, String p1, Integer p2) { System.scheduleBatch(p0, p1, p2); }
  void m48(Double p0, String p1, Integer p2) { System.scheduleBatch(p0, p1, p2); }
  void m49(String p1, Integer p2, Integer p3) { System.scheduleBatch(null, p1, p2, p3); }
  void m50(Long p0, String p1, Integer p2, Integer p3) { System.scheduleBatch(p0, p1, p2, p3); }
  void m51(Double p0, String p1, Integer p2, Integer p3) { System.scheduleBatch(p0, p1, p2, p3); }
  void m52(String p0) { System.abortJob(p0); }
  void m53(String p0, Integer p1) { System.abortJob(p0, p1); }
  void m54() { System.abortJob(); }
  void m55(Long p0) { System.abortJob(p0); }
  void m56() { System.isFuture(); }
  void m57(Integer p0) { System.isFuture(p0); }
  void m58() { System.isQueueable(); }
  void m59(Integer p0) { System.isQueueable(p0); }
  void m60() { System.isBatch(); }
  void m61(Integer p0) { System.isBatch(p0); }
  void m62() { System.isScheduled(); }
  void m63(Integer p0) { System.isScheduled(p0); }
  void m64() { System.Limits.getQueueableJobs(); }
  void m65(Integer p0) { System.Limits.getQueueableJobs(p0); }
  void m66() { System.Limits.getLimitQueueableJobs(); }
  void m67(Integer p0) { System.Limits.getLimitQueueableJobs(p0); }
  void m68(System.FinalizerContext v) { v.getResult(); }
  void m69(System.FinalizerContext v, Integer p0) { v.getResult(p0); }
  void m70(System.FinalizerContext v) { v.getException(); }
  void m71(System.FinalizerContext v, Integer p0) { v.getException(p0); }
  void m72(System.FinalizerContext v) { v.getAsyncApexJobId(); }
  void m73(System.FinalizerContext v, Integer p0) { v.getAsyncApexJobId(p0); }
  void m74(System.FinalizerContext v) { v.getRequestId(); }
  void m75(System.FinalizerContext v, Integer p0) { v.getRequestId(p0); }
  void m76() { System.AsyncInfo.getCurrentQueueableStackDepth(); }
  void m77(Integer p0) { System.AsyncInfo.getCurrentQueueableStackDepth(p0); }
  void m78() { System.AsyncInfo.getMaximumQueueableStackDepth(); }
  void m79(Integer p0) { System.AsyncInfo.getMaximumQueueableStackDepth(p0); }
  void m80() { System.AsyncInfo.hasMaxStackDepth(); }
  void m81(Integer p0) { System.AsyncInfo.hasMaxStackDepth(p0); }
  void m82() { System.QueueableDuplicateSignature.Builder(); }
  void m83(Integer p0) { System.QueueableDuplicateSignature.Builder(p0); }
  void m84(System.QueueableDuplicateSignature v) { v.toString(); }
  void m85(System.QueueableDuplicateSignature v, Integer p0) { v.toString(p0); }
  void m86() { System.Request.getCurrent(); }
  void m87(Integer p0) { System.Request.getCurrent(p0); }
  void m88(System.Request v) { v.getRequestId(); }
  void m89(System.Request v, Integer p0) { v.getRequestId(p0); }
  void m90(System.Request v) { v.getQuiddity(); }
  void m91(System.Request v, Integer p0) { v.getQuiddity(p0); }
  void m92() { Database.executeBatch(); }
  void m93() { Database.executeBatch(null); }
  void m94(Long p0) { Database.executeBatch(p0); }
  void m95(Integer p1) { Database.executeBatch(null, p1); }
  void m96(Long p0, Integer p1) { Database.executeBatch(p0, p1); }
  void m97(Double p0, Integer p1) { Database.executeBatch(p0, p1); }
  void m98(Database.BatchableContext v) { v.getJobId(); }
  void m99(Database.BatchableContext v, Integer p0) { v.getJobId(p0); }
  void m100(Database.BatchableContext v) { v.getChildJobId(); }
  void m101(Database.BatchableContext v, Integer p0) { v.getChildJobId(p0); }
  void m102(System.QueueableContext v) { v.getJobId(); }
  void m103(System.QueueableContext v, Integer p0) { v.getJobId(p0); }
  void m104(System.SchedulableContext v) { v.getTriggerId(); }
  void m105(System.SchedulableContext v, Integer p0) { v.getTriggerId(p0); }
  void m106(Auth.JWT v) { v.getIss(); }
  void m107(Auth.JWT v, Integer p0) { v.getIss(p0); }
  void m108(Auth.JWT v) { v.getSub(); }
  void m109(Auth.JWT v, Integer p0) { v.getSub(p0); }
  void m110(Auth.JWT v) { v.getAud(); }
  void m111(Auth.JWT v, Integer p0) { v.getAud(p0); }
  void m112(Auth.JWT v) { v.getValidityLength(); }
  void m113(Auth.JWT v, Integer p0) { v.getValidityLength(p0); }
  void m114(Auth.JWT v) { v.getAdditionalClaims(); }
  void m115(Auth.JWT v, Integer p0) { v.getAdditionalClaims(p0); }
  void m116(Auth.JWT v, String p0) { v.setIss(p0); }
  void m117(Auth.JWT v, String p0, Integer p1) { v.setIss(p0, p1); }
  void m118(Auth.JWT v) { v.setIss(); }
  void m119(Auth.JWT v, Long p0) { v.setIss(p0); }
  void m120(Auth.JWT v, String p0) { v.setSub(p0); }
  void m121(Auth.JWT v, String p0, Integer p1) { v.setSub(p0, p1); }
  void m122(Auth.JWT v) { v.setSub(); }
  void m123(Auth.JWT v, Long p0) { v.setSub(p0); }
  void m124(Auth.JWT v, String p0) { v.setAud(p0); }
  void m125(Auth.JWT v, String p0, Integer p1) { v.setAud(p0, p1); }
  void m126(Auth.JWT v) { v.setAud(); }
  void m127(Auth.JWT v, Long p0) { v.setAud(p0); }
  void m128(Auth.JWT v, Integer p0) { v.setValidityLength(p0); }
  void m129(Auth.JWT v, Integer p0, Integer p1) { v.setValidityLength(p0, p1); }
  void m130(Auth.JWT v) { v.setValidityLength(); }
  void m131(Auth.JWT v, Long p0) { v.setValidityLength(p0); }
  void m132(Auth.JWT v, Map<String,Object> p0) { v.setAdditionalClaims(p0); }
  void m133(Auth.JWT v, Map<String,Object> p0, Integer p1) { v.setAdditionalClaims(p0, p1); }
  void m134(Auth.JWT v) { v.setAdditionalClaims(); }
  void m135(Auth.JWT v, Long p0) { v.setAdditionalClaims(p0); }
  void m136(Auth.JWT v) { v.toJSONString(); }
  void m137(Auth.JWT v, Integer p0) { v.toJSONString(p0); }
  void m138(Auth.JWS v) { v.getCompactSerialization(); }
  void m139(Auth.JWS v, Integer p0) { v.getCompactSerialization(p0); }
  void m140(Auth.JWTBearerTokenExchange v) { v.getGrantType(); }
  void m141(Auth.JWTBearerTokenExchange v, Integer p0) { v.getGrantType(p0); }
  void m142(Auth.JWTBearerTokenExchange v) { v.getAccessToken(); }
  void m143(Auth.JWTBearerTokenExchange v, Integer p0) { v.getAccessToken(p0); }
  void m144(String p0) { Blob.valueOf(p0); }
  void m145(String p0, Integer p1) { Blob.valueOf(p0, p1); }
  void m146() { Blob.valueOf(); }
  void m147(Long p0) { Blob.valueOf(p0); }
  void m148(String p0) { Blob.toPdf(p0); }
  void m149(String p0, Integer p1) { Blob.toPdf(p0, p1); }
  void m150() { Blob.toPdf(); }
  void m151(Long p0) { Blob.toPdf(p0); }
  void m152(Blob v) { v.size(); }
  void m153(Blob v, Integer p0) { v.size(p0); }
  void m154(Blob v) { v.toString(); }
  void m155(Blob v, Integer p0) { v.toString(p0); }
  void m156(Blob v, Object p0) { v.equals(p0); }
  void m157(Blob v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m158(Blob v) { v.equals(); }
  void m159(Blob v) { v.hashCode(); }
  void m160(Blob v, Integer p0) { v.hashCode(p0); }
  void m161(String p0, String p1, String p2) { Cache.Partition.createFullyQualifiedKey(p0, p1, p2); }
  void m162(String p0, String p1, String p2, Integer p3) { Cache.Partition.createFullyQualifiedKey(p0, p1, p2, p3); }
  void m163(String p0, String p1) { Cache.Partition.createFullyQualifiedKey(p0, p1); }
  void m164(Long p0, String p1, String p2) { Cache.Partition.createFullyQualifiedKey(p0, p1, p2); }
  void m165(Double p0, String p1, String p2) { Cache.Partition.createFullyQualifiedKey(p0, p1, p2); }
  void m166(String p0, String p1) { Cache.Partition.createFullyQualifiedPartition(p0, p1); }
  void m167(String p0, String p1, Integer p2) { Cache.Partition.createFullyQualifiedPartition(p0, p1, p2); }
  void m168(String p0) { Cache.Partition.createFullyQualifiedPartition(p0); }
  void m169(Long p0, String p1) { Cache.Partition.createFullyQualifiedPartition(p0, p1); }
  void m170(Double p0, String p1) { Cache.Partition.createFullyQualifiedPartition(p0, p1); }
  void m171(Cache.Partition v) { v.getName(); }
  void m172(Cache.Partition v, Integer p0) { v.getName(p0); }
  void m173(Cache.Partition v) { v.isAvailable(); }
  void m174(Cache.Partition v, Integer p0) { v.isAvailable(p0); }
  void m175(Cache.Partition v) { v.getCapacity(); }
  void m176(Cache.Partition v, Integer p0) { v.getCapacity(p0); }
  void m177(Cache.Partition v, String p0) { v.contains(p0); }
  void m178(Cache.Partition v, String p0, Integer p1) { v.contains(p0, p1); }
  void m179(Cache.Partition v) { v.contains(); }
  void m180(Cache.Partition v) { v.contains(null); }
  void m181(Cache.Partition v, Long p0) { v.contains(p0); }
  void m182(Cache.Partition v, Set<String> p0, Integer p1) { v.contains(p0, p1); }
  void m183(Cache.Partition v, String p0) { v.get(p0); }
  void m184(Cache.Partition v, String p0, Integer p1) { v.get(p0, p1); }
  void m185(Cache.Partition v) { v.get(); }
  void m186(Cache.Partition v) { v.get(null); }
  void m187(Cache.Partition v, Long p0) { v.get(p0); }
  void m188(Cache.Partition v, Set<String> p0, Integer p1) { v.get(p0, p1); }
  void m189(Cache.Partition v, Type p0, String p1) { v.get(p0, p1); }
  void m190(Cache.Partition v, Type p0, String p1, Integer p2) { v.get(p0, p1, p2); }
  void m191(Cache.Partition v, System.Type p0, String p1, Integer p2) { v.get(p0, p1, p2); }
  void m192(Cache.Partition v, String p0, Object p1) { v.put(p0, p1); }
  void m193(Cache.Partition v, String p0, Object p1, Integer p2) { v.put(p0, p1, p2); }
  void m194(Cache.Partition v, String p0) { v.put(p0); }
  void m195(Cache.Partition v, Long p0, Object p1) { v.put(p0, p1); }
  void m196(Cache.Partition v, Double p0, Object p1) { v.put(p0, p1); }
  void m197(Cache.Partition v, String p0, Object p1, Integer p2, Integer p3) { v.put(p0, p1, p2, p3); }
  void m198(Cache.Partition v, Long p0, Object p1, Integer p2) { v.put(p0, p1, p2); }
  void m199(Cache.Partition v, Double p0, Object p1, Integer p2) { v.put(p0, p1, p2); }
}
// next class
public class Sb_Nb_Call_1C {
  void m0(Cache.Partition v, String p0, Object p1) { v.put(p0, p1, null); }
  void m1(Cache.Partition v, String p0, Object p1, Cache.Visibility p2, Integer p3) { v.put(p0, p1, p2, p3); }
  void m2(Cache.Partition v, String p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4) { v.put(p0, p1, p2, p3, p4); }
  void m3(Cache.Partition v, String p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4, Integer p5) { v.put(p0, p1, p2, p3, p4, p5); }
  void m4(Cache.Partition v, Long p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4) { v.put(p0, p1, p2, p3, p4); }
  void m5(Cache.Partition v, Double p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4) { v.put(p0, p1, p2, p3, p4); }
  void m6(Cache.Partition v, String p0, Object p1, Integer p2, cache.Visibility p3, Boolean p4, Integer p5) { v.put(p0, p1, p2, p3, p4, p5); }
  void m7(Cache.Partition v, String p0) { v.remove(p0); }
  void m8(Cache.Partition v, String p0, Integer p1) { v.remove(p0, p1); }
  void m9(Cache.Partition v) { v.remove(); }
  void m10(Cache.Partition v, Long p0) { v.remove(p0); }
  void m11(Cache.Partition v, Type p0, String p1) { v.remove(p0, p1); }
  void m12(Cache.Partition v, Type p0, String p1, Integer p2) { v.remove(p0, p1, p2); }
  void m13(Cache.Partition v, Long p0, String p1) { v.remove(p0, p1); }
  void m14(Cache.Partition v, System.Type p0, String p1, Integer p2) { v.remove(p0, p1, p2); }
  void m15(Cache.Partition v) { v.getKeys(); }
  void m16(Cache.Partition v, Integer p0) { v.getKeys(p0); }
  void m17(String p0, String p1, String p2) { Cache.OrgPartition.createFullyQualifiedKey(p0, p1, p2); }
  void m18(String p0, String p1, String p2, Integer p3) { Cache.OrgPartition.createFullyQualifiedKey(p0, p1, p2, p3); }
  void m19(String p0, String p1) { Cache.OrgPartition.createFullyQualifiedKey(p0, p1); }
  void m20(Long p0, String p1, String p2) { Cache.OrgPartition.createFullyQualifiedKey(p0, p1, p2); }
  void m21(Double p0, String p1, String p2) { Cache.OrgPartition.createFullyQualifiedKey(p0, p1, p2); }
  void m22(String p0, String p1) { Cache.OrgPartition.createFullyQualifiedPartition(p0, p1); }
  void m23(String p0, String p1, Integer p2) { Cache.OrgPartition.createFullyQualifiedPartition(p0, p1, p2); }
  void m24(String p0) { Cache.OrgPartition.createFullyQualifiedPartition(p0); }
  void m25(Long p0, String p1) { Cache.OrgPartition.createFullyQualifiedPartition(p0, p1); }
  void m26(Double p0, String p1) { Cache.OrgPartition.createFullyQualifiedPartition(p0, p1); }
  void m27(String p0, String p1, String p2) { Cache.SessionPartition.createFullyQualifiedKey(p0, p1, p2); }
  void m28(String p0, String p1, String p2, Integer p3) { Cache.SessionPartition.createFullyQualifiedKey(p0, p1, p2, p3); }
  void m29(String p0, String p1) { Cache.SessionPartition.createFullyQualifiedKey(p0, p1); }
  void m30(Long p0, String p1, String p2) { Cache.SessionPartition.createFullyQualifiedKey(p0, p1, p2); }
  void m31(Double p0, String p1, String p2) { Cache.SessionPartition.createFullyQualifiedKey(p0, p1, p2); }
  void m32(String p0, String p1) { Cache.SessionPartition.createFullyQualifiedPartition(p0, p1); }
  void m33(String p0, String p1, Integer p2) { Cache.SessionPartition.createFullyQualifiedPartition(p0, p1, p2); }
  void m34(String p0) { Cache.SessionPartition.createFullyQualifiedPartition(p0); }
  void m35(Long p0, String p1) { Cache.SessionPartition.createFullyQualifiedPartition(p0, p1); }
  void m36(Double p0, String p1) { Cache.SessionPartition.createFullyQualifiedPartition(p0, p1); }
  void m37(String p0) { Cache.Org.getPartition(p0); }
  void m38(String p0, Integer p1) { Cache.Org.getPartition(p0, p1); }
  void m39() { Cache.Org.getPartition(); }
  void m40(Long p0) { Cache.Org.getPartition(p0); }
  void m41(String p0, Object p1) { Cache.Org.put(p0, p1); }
  void m42(String p0, Object p1, Integer p2) { Cache.Org.put(p0, p1, p2); }
  void m43(String p0) { Cache.Org.put(p0); }
  void m44(Long p0, Object p1) { Cache.Org.put(p0, p1); }
  void m45(Double p0, Object p1) { Cache.Org.put(p0, p1); }
  void m46(String p0, Object p1, Integer p2, Integer p3) { Cache.Org.put(p0, p1, p2, p3); }
  void m47(Long p0, Object p1, Integer p2) { Cache.Org.put(p0, p1, p2); }
  void m48(Double p0, Object p1, Integer p2) { Cache.Org.put(p0, p1, p2); }
  void m49(String p0, Object p1) { Cache.Org.put(p0, p1, null); }
  void m50(String p0, Object p1, Cache.Visibility p2, Integer p3) { Cache.Org.put(p0, p1, p2, p3); }
  void m51(String p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4) { Cache.Org.put(p0, p1, p2, p3, p4); }
  void m52(String p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4, Integer p5) { Cache.Org.put(p0, p1, p2, p3, p4, p5); }
  void m53(Long p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4) { Cache.Org.put(p0, p1, p2, p3, p4); }
  void m54(Double p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4) { Cache.Org.put(p0, p1, p2, p3, p4); }
  void m55(String p0, Object p1, Integer p2, cache.Visibility p3, Boolean p4, Integer p5) { Cache.Org.put(p0, p1, p2, p3, p4, p5); }
  void m56(String p0) { Cache.Org.contains(p0); }
  void m57(String p0, Integer p1) { Cache.Org.contains(p0, p1); }
  void m58() { Cache.Org.contains(); }
  void m59() { Cache.Org.contains(null); }
  void m60(Long p0) { Cache.Org.contains(p0); }
  void m61(Set<String> p0, Integer p1) { Cache.Org.contains(p0, p1); }
  void m62(String p0) { Cache.Org.get(p0); }
  void m63(String p0, Integer p1) { Cache.Org.get(p0, p1); }
  void m64() { Cache.Org.get(); }
  void m65() { Cache.Org.get(null); }
  void m66(Long p0) { Cache.Org.get(p0); }
  void m67(Set<String> p0, Integer p1) { Cache.Org.get(p0, p1); }
  void m68(Type p0, String p1) { Cache.Org.get(p0, p1); }
  void m69(Type p0, String p1, Integer p2) { Cache.Org.get(p0, p1, p2); }
  void m70(System.Type p0, String p1, Integer p2) { Cache.Org.get(p0, p1, p2); }
  void m71(String p0) { Cache.Org.remove(p0); }
  void m72(String p0, Integer p1) { Cache.Org.remove(p0, p1); }
  void m73() { Cache.Org.remove(); }
  void m74() { Cache.Org.remove(null); }
  void m75(Long p0) { Cache.Org.remove(p0); }
  void m76(Type p0, String p1) { Cache.Org.remove(p0, p1); }
  void m77(Type p0, String p1, Integer p2) { Cache.Org.remove(p0, p1, p2); }
  void m78(Long p0, String p1) { Cache.Org.remove(p0, p1); }
  void m79(System.Type p0, String p1, Integer p2) { Cache.Org.remove(p0, p1, p2); }
  void m80(String p0) { Cache.Session.getPartition(p0); }
  void m81(String p0, Integer p1) { Cache.Session.getPartition(p0, p1); }
  void m82() { Cache.Session.getPartition(); }
  void m83(Long p0) { Cache.Session.getPartition(p0); }
  void m84(String p0, Object p1) { Cache.Session.put(p0, p1); }
  void m85(String p0, Object p1, Integer p2) { Cache.Session.put(p0, p1, p2); }
  void m86(String p0) { Cache.Session.put(p0); }
  void m87(Long p0, Object p1) { Cache.Session.put(p0, p1); }
  void m88(Double p0, Object p1) { Cache.Session.put(p0, p1); }
  void m89(String p0, Object p1, Integer p2, Integer p3) { Cache.Session.put(p0, p1, p2, p3); }
  void m90(Long p0, Object p1, Integer p2) { Cache.Session.put(p0, p1, p2); }
  void m91(Double p0, Object p1, Integer p2) { Cache.Session.put(p0, p1, p2); }
  void m92(String p0, Object p1) { Cache.Session.put(p0, p1, null); }
  void m93(String p0, Object p1, Cache.Visibility p2, Integer p3) { Cache.Session.put(p0, p1, p2, p3); }
  void m94(String p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4) { Cache.Session.put(p0, p1, p2, p3, p4); }
  void m95(String p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4, Integer p5) { Cache.Session.put(p0, p1, p2, p3, p4, p5); }
  void m96(Long p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4) { Cache.Session.put(p0, p1, p2, p3, p4); }
  void m97(Double p0, Object p1, Integer p2, Cache.Visibility p3, Boolean p4) { Cache.Session.put(p0, p1, p2, p3, p4); }
  void m98(String p0, Object p1, Integer p2, cache.Visibility p3, Boolean p4, Integer p5) { Cache.Session.put(p0, p1, p2, p3, p4, p5); }
  void m99(String p0) { Cache.Session.contains(p0); }
  void m100(String p0, Integer p1) { Cache.Session.contains(p0, p1); }
  void m101() { Cache.Session.contains(); }
  void m102() { Cache.Session.contains(null); }
  void m103(Long p0) { Cache.Session.contains(p0); }
  void m104(Set<String> p0, Integer p1) { Cache.Session.contains(p0, p1); }
  void m105(String p0) { Cache.Session.get(p0); }
  void m106(String p0, Integer p1) { Cache.Session.get(p0, p1); }
  void m107() { Cache.Session.get(); }
  void m108() { Cache.Session.get(null); }
  void m109(Long p0) { Cache.Session.get(p0); }
  void m110(Set<String> p0, Integer p1) { Cache.Session.get(p0, p1); }
  void m111(Type p0, String p1) { Cache.Session.get(p0, p1); }
  void m112(Type p0, String p1, Integer p2) { Cache.Session.get(p0, p1, p2); }
  void m113(System.Type p0, String p1, Integer p2) { Cache.Session.get(p0, p1, p2); }
  void m114(String p0) { Cache.Session.remove(p0); }
  void m115(String p0, Integer p1) { Cache.Session.remove(p0, p1); }
  void m116() { Cache.Session.remove(); }
  void m117(Long p0) { Cache.Session.remove(p0); }
  void m118(Type p0, String p1) { Cache.Session.remove(p0, p1); }
  void m119(Type p0, String p1, Integer p2) { Cache.Session.remove(p0, p1, p2); }
  void m120(Long p0, String p1) { Cache.Session.remove(p0, p1); }
  void m121(System.Type p0, String p1, Integer p2) { Cache.Session.remove(p0, p1, p2); }
  void m122() { Cache.Session.isAvailable(); }
  void m123(Integer p0) { Cache.Session.isAvailable(p0); }
  void m124(EventBus.ChangeEventHeader v) { v.getEntityName(); }
  void m125(EventBus.ChangeEventHeader v, Integer p0) { v.getEntityName(p0); }
  void m126(EventBus.ChangeEventHeader v) { v.getRecordIds(); }
  void m127(EventBus.ChangeEventHeader v, Integer p0) { v.getRecordIds(p0); }
  void m128(EventBus.ChangeEventHeader v) { v.getChangeType(); }
  void m129(EventBus.ChangeEventHeader v, Integer p0) { v.getChangeType(p0); }
  void m130(EventBus.ChangeEventHeader v) { v.getChangeOrigin(); }
  void m131(EventBus.ChangeEventHeader v, Integer p0) { v.getChangeOrigin(p0); }
  void m132(EventBus.ChangeEventHeader v) { v.getTransactionKey(); }
  void m133(EventBus.ChangeEventHeader v, Integer p0) { v.getTransactionKey(p0); }
  void m134(EventBus.ChangeEventHeader v) { v.getSequenceNumber(); }
  void m135(EventBus.ChangeEventHeader v, Integer p0) { v.getSequenceNumber(p0); }
  void m136(EventBus.ChangeEventHeader v) { v.getCommitTimestamp(); }
  void m137(EventBus.ChangeEventHeader v, Integer p0) { v.getCommitTimestamp(p0); }
  void m138(EventBus.ChangeEventHeader v) { v.getCommitUser(); }
  void m139(EventBus.ChangeEventHeader v, Integer p0) { v.getCommitUser(p0); }
  void m140(EventBus.ChangeEventHeader v) { v.getCommitNumber(); }
  void m141(EventBus.ChangeEventHeader v, Integer p0) { v.getCommitNumber(p0); }
  void m142(EventBus.ChangeEventHeader v) { v.getNulledFields(); }
  void m143(EventBus.ChangeEventHeader v, Integer p0) { v.getNulledFields(p0); }
  void m144(EventBus.ChangeEventHeader v) { v.getDiffFields(); }
  void m145(EventBus.ChangeEventHeader v, Integer p0) { v.getDiffFields(p0); }
  void m146(EventBus.ChangeEventHeader v) { v.getChangedFields(); }
  void m147(EventBus.ChangeEventHeader v, Integer p0) { v.getChangedFields(p0); }
  void m148(EventBus.ChangeEventHeader v) { v.toString(); }
  void m149(EventBus.ChangeEventHeader v, Integer p0) { v.toString(p0); }
  void m150(EventBus.ChangeEventHeader v, Object p0) { v.equals(p0); }
  void m151(EventBus.ChangeEventHeader v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m152(EventBus.ChangeEventHeader v) { v.equals(); }
  void m153(Compression.ZipEntry v) { v.getName(); }
  void m154(Compression.ZipEntry v, Integer p0) { v.getName(p0); }
  void m155(Compression.ZipEntry v) { v.getUncompressedSize(); }
  void m156(Compression.ZipEntry v, Integer p0) { v.getUncompressedSize(p0); }
  void m157(Compression.ZipEntry v) { v.getCompressedSize(); }
  void m158(Compression.ZipEntry v, Integer p0) { v.getCompressedSize(p0); }
  void m159(Compression.ZipEntry v) { v.getLastModifiedTime(); }
  void m160(Compression.ZipEntry v, Integer p0) { v.getLastModifiedTime(p0); }
  void m161(Compression.ZipEntry v) { v.getComment(); }
  void m162(Compression.ZipEntry v, Integer p0) { v.getComment(p0); }
  void m163(Compression.ZipWriter v, String p0, Blob p1) { v.addEntry(p0, p1); }
  void m164(Compression.ZipWriter v, String p0, Blob p1, Integer p2) { v.addEntry(p0, p1, p2); }
  void m165(Compression.ZipWriter v, String p0) { v.addEntry(p0); }
  void m166(Compression.ZipWriter v, Long p0, Blob p1) { v.addEntry(p0, p1); }
  void m167(Compression.ZipWriter v, Double p0, Blob p1) { v.addEntry(p0, p1); }
  void m168(Compression.ZipWriter v, String p0, String p1, Datetime p2, compression.Method p3, Blob p4) { v.addEntry(p0, p1, p2, p3, p4); }
  void m169(Compression.ZipWriter v, compression.ZipEntry p0) { v.addEntry(p0); }
  void m170(Compression.ZipWriter v) { v.addEntry(); }
  void m171(Compression.ZipWriter v) { v.getArchive(); }
  void m172(Compression.ZipWriter v, Integer p0) { v.getArchive(p0); }
  void m173(Compression.ZipReader v) { v.getEntries(); }
  void m174(Compression.ZipReader v, Integer p0) { v.getEntries(p0); }
  void m175(Compression.ZipReader v) { v.getEntriesMap(); }
  void m176(Compression.ZipReader v, Integer p0) { v.getEntriesMap(p0); }
  void m177(Compression.ZipReader v, String p0) { v.getEntry(p0); }
  void m178(Compression.ZipReader v, String p0, Integer p1) { v.getEntry(p0, p1); }
  void m179(Compression.ZipReader v) { v.getEntry(); }
  void m180(Compression.ZipReader v, Long p0) { v.getEntry(p0); }
  void m181(Compression.ZipReader v, String p0) { v.extract(p0); }
  void m182(Compression.ZipReader v, String p0, Integer p1) { v.extract(p0, p1); }
  void m183(Compression.ZipReader v) { v.extract(); }
  void m184(Compression.ZipReader v) { v.extract(null); }
  void m185(Compression.ZipReader v, Long p0) { v.extract(p0); }
  void m186(Compression.ZipReader v, Compression.ZipEntry p0, Integer p1) { v.extract(p0, p1); }
  void m187(String p0) { System.Continuation.getResponse(p0); }
  void m188(String p0, Integer p1) { System.Continuation.getResponse(p0, p1); }
  void m189() { System.Continuation.getResponse(); }
  void m190(Long p0) { System.Continuation.getResponse(p0); }
  void m191(System.Continuation v) { v.toString(); }
  void m192(System.Continuation v, Integer p0) { v.toString(p0); }
  void m193(System.Continuation v, Object p0) { v.equals(p0); }
  void m194(System.Continuation v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m195(System.Continuation v) { v.equals(); }
  void m196(System.Continuation v) { v.hashCode(); }
  void m197(System.Continuation v, Integer p0) { v.hashCode(p0); }
  void m198(System.Continuation v, HttpRequest p0) { v.addHttpRequest(p0); }
  void m199(System.Continuation v, HttpRequest p0, Integer p1) { v.addHttpRequest(p0, p1); }
}
// next class
public class Sb_Nb_Call_2C {
  void m0(System.Continuation v) { v.addHttpRequest(); }
  void m1(System.Continuation v, Long p0) { v.addHttpRequest(p0); }
  void m2(System.Continuation v, System.HttpRequest p0, Integer p1) { v.addHttpRequest(p0, p1); }
  void m3(System.Continuation v) { v.getRequests(); }
  void m4(System.Continuation v, Integer p0) { v.getRequests(p0); }
  void m5(String p0, HttpResponse p1) { System.Test.setContinuationResponse(p0, p1); }
  void m6(String p0, HttpResponse p1, Integer p2) { System.Test.setContinuationResponse(p0, p1, p2); }
  void m7(String p0) { System.Test.setContinuationResponse(p0); }
  void m8(Long p0, HttpResponse p1) { System.Test.setContinuationResponse(p0, p1); }
  void m9(Double p0, HttpResponse p1) { System.Test.setContinuationResponse(p0, p1); }
  void m10(String p0, System.HttpResponse p1, Integer p2) { System.Test.setContinuationResponse(p0, p1, p2); }
  void m11(Object p0, Continuation p1) { System.Test.invokeContinuationMethod(p0, p1); }
  void m12(Object p0, Continuation p1, Integer p2) { System.Test.invokeContinuationMethod(p0, p1, p2); }
  void m13(Object p0) { System.Test.invokeContinuationMethod(p0); }
  void m14(Object p0, Long p1) { System.Test.invokeContinuationMethod(p0, p1); }
  void m15(Object p0, Double p1) { System.Test.invokeContinuationMethod(p0, p1); }
  void m16(Object p0, System.Continuation p1, Integer p2) { System.Test.invokeContinuationMethod(p0, p1, p2); }
  void m17(System.Cookie v) { v.getName(); }
  void m18(System.Cookie v, Integer p0) { v.getName(p0); }
  void m19(System.Cookie v) { v.getValue(); }
  void m20(System.Cookie v, Integer p0) { v.getValue(p0); }
  void m21(System.Cookie v) { v.getPath(); }
  void m22(System.Cookie v, Integer p0) { v.getPath(p0); }
  void m23(System.Cookie v) { v.getMaxAge(); }
  void m24(System.Cookie v, Integer p0) { v.getMaxAge(p0); }
  void m25(System.Cookie v) { v.isSecure(); }
  void m26(System.Cookie v, Integer p0) { v.isSecure(p0); }
  void m27(System.Cookie v) { v.isHttpOnly(); }
  void m28(System.Cookie v, Integer p0) { v.isHttpOnly(p0); }
  void m29(System.Cookie v) { v.getSameSite(); }
  void m30(System.Cookie v, Integer p0) { v.getSameSite(p0); }
  void m31(System.Cookie v) { v.getDomain(); }
  void m32(System.Cookie v, Integer p0) { v.getDomain(p0); }
  void m33(System.Cookie v) { v.toString(); }
  void m34(System.Cookie v, Integer p0) { v.toString(p0); }
  void m35() { System.UUID.randomUUID(); }
  void m36(Integer p0) { System.UUID.randomUUID(p0); }
  void m37(String p0) { System.UUID.fromString(p0); }
  void m38(String p0, Integer p1) { System.UUID.fromString(p0, p1); }
  void m39() { System.UUID.fromString(); }
  void m40(Long p0) { System.UUID.fromString(p0); }
  void m41(System.UUID v) { v.toString(); }
  void m42(System.UUID v, Integer p0) { v.toString(p0); }
  void m43(System.UUID v, Object p0) { v.equals(p0); }
  void m44(System.UUID v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m45(System.UUID v) { v.equals(); }
  void m46(System.UUID v) { v.hashCode(); }
  void m47(System.UUID v, Integer p0) { v.hashCode(p0); }
  void m48() { System.Crypto.getRandomInteger(); }
  void m49(Integer p0) { System.Crypto.getRandomInteger(p0); }
  void m50(String p0, Blob p1) { System.Crypto.generateDigest(p0, p1); }
  void m51(String p0, Blob p1, Integer p2) { System.Crypto.generateDigest(p0, p1, p2); }
  void m52(String p0) { System.Crypto.generateDigest(p0); }
  void m53(Long p0, Blob p1) { System.Crypto.generateDigest(p0, p1); }
  void m54(Double p0, Blob p1) { System.Crypto.generateDigest(p0, p1); }
  void m55(String p0, Blob p1, Blob p2) { System.Crypto.generateMac(p0, p1, p2); }
  void m56(String p0, Blob p1, Blob p2, Integer p3) { System.Crypto.generateMac(p0, p1, p2, p3); }
  void m57(String p0, Blob p1) { System.Crypto.generateMac(p0, p1); }
  void m58(Long p0, Blob p1, Blob p2) { System.Crypto.generateMac(p0, p1, p2); }
  void m59(Double p0, Blob p1, Blob p2) { System.Crypto.generateMac(p0, p1, p2); }
  void m60(String p0, Blob p1, Blob p2, Blob p3) { System.Crypto.verifyHMAC(p0, p1, p2, p3); }
  void m61(String p0, Blob p1, Blob p2, Blob p3, Integer p4) { System.Crypto.verifyHMAC(p0, p1, p2, p3, p4); }
  void m62(String p0, Blob p1, Blob p2) { System.Crypto.verifyHMAC(p0, p1, p2); }
  void m63(Long p0, Blob p1, Blob p2, Blob p3) { System.Crypto.verifyHMAC(p0, p1, p2, p3); }
  void m64(Double p0, Blob p1, Blob p2, Blob p3) { System.Crypto.verifyHMAC(p0, p1, p2, p3); }
  void m65(Integer p0) { System.Crypto.generateAesKey(p0); }
  void m66(Integer p0, Integer p1) { System.Crypto.generateAesKey(p0, p1); }
  void m67() { System.Crypto.generateAesKey(); }
  void m68(Long p0) { System.Crypto.generateAesKey(p0); }
  void m69(String p0, Blob p1, Blob p2, Blob p3) { System.Crypto.encrypt(p0, p1, p2, p3); }
  void m70(String p0, Blob p1, Blob p2, Blob p3, Integer p4) { System.Crypto.encrypt(p0, p1, p2, p3, p4); }
  void m71(String p0, Blob p1, Blob p2) { System.Crypto.encrypt(p0, p1, p2); }
  void m72(Long p0, Blob p1, Blob p2, Blob p3) { System.Crypto.encrypt(p0, p1, p2, p3); }
  void m73(Double p0, Blob p1, Blob p2, Blob p3) { System.Crypto.encrypt(p0, p1, p2, p3); }
  void m74(String p0, String p1, Blob p2, Blob p3, Blob p4, Blob p5, Blob p6, Blob p7, Blob p8) { System.Crypto.encrypt(p0, p1, p2, p3, p4, p5, p6, p7, p8); }
  void m75(String p0, String p1, Blob p2, Blob p3, Blob p4, Blob p5, Blob p6, Blob p7, Blob p8, Integer p9) { System.Crypto.encrypt(p0, p1, p2, p3, p4, p5, p6, p7, p8, p9); }
  void m76(String p0, String p1, Blob p2, Blob p3, Blob p4, Blob p5, Blob p6, Blob p7) { System.Crypto.encrypt(p0, p1, p2, p3, p4, p5, p6, p7); }
  void m77(Long p0, String p1, Blob p2, Blob p3, Blob p4, Blob p5, Blob p6, Blob p7, Blob p8) { System.Crypto.encrypt(p0, p1, p2, p3, p4, p5, p6, p7, p8); }
  void m78(Double p0, String p1, Blob p2, Blob p3, Blob p4, Blob p5, Blob p6, Blob p7, Blob p8) { System.Crypto.encrypt(p0, p1, p2, p3, p4, p5, p6, p7, p8); }
  void m79(String p0, Blob p1, Blob p2, Blob p3) { System.Crypto.decrypt(p0, p1, p2, p3); }
  void m80(String p0, Blob p1, Blob p2, Blob p3, Integer p4) { System.Crypto.decrypt(p0, p1, p2, p3, p4); }
  void m81(String p0, Blob p1, Blob p2) { System.Crypto.decrypt(p0, p1, p2); }
  void m82(Long p0, Blob p1, Blob p2, Blob p3) { System.Crypto.decrypt(p0, p1, p2, p3); }
  void m83(Double p0, Blob p1, Blob p2, Blob p3) { System.Crypto.decrypt(p0, p1, p2, p3); }
  void m84(String p0, String p1, Blob p2, Blob p3, Blob p4, Blob p5, Blob p6, Blob p7, Blob p8) { System.Crypto.decrypt(p0, p1, p2, p3, p4, p5, p6, p7, p8); }
  void m85(String p0, String p1, Blob p2, Blob p3, Blob p4, Blob p5, Blob p6, Blob p7, Blob p8, Integer p9) { System.Crypto.decrypt(p0, p1, p2, p3, p4, p5, p6, p7, p8, p9); }
  void m86(String p0, String p1, Blob p2, Blob p3, Blob p4, Blob p5, Blob p6, Blob p7) { System.Crypto.decrypt(p0, p1, p2, p3, p4, p5, p6, p7); }
  void m87(Long p0, String p1, Blob p2, Blob p3, Blob p4, Blob p5, Blob p6, Blob p7, Blob p8) { System.Crypto.decrypt(p0, p1, p2, p3, p4, p5, p6, p7, p8); }
  void m88(Double p0, String p1, Blob p2, Blob p3, Blob p4, Blob p5, Blob p6, Blob p7, Blob p8) { System.Crypto.decrypt(p0, p1, p2, p3, p4, p5, p6, p7, p8); }
  void m89(String p0, Blob p1, Blob p2) { System.Crypto.encryptWithManagedIV(p0, p1, p2); }
  void m90(String p0, Blob p1, Blob p2, Integer p3) { System.Crypto.encryptWithManagedIV(p0, p1, p2, p3); }
  void m91(String p0, Blob p1) { System.Crypto.encryptWithManagedIV(p0, p1); }
  void m92(Long p0, Blob p1, Blob p2) { System.Crypto.encryptWithManagedIV(p0, p1, p2); }
  void m93(Double p0, Blob p1, Blob p2) { System.Crypto.encryptWithManagedIV(p0, p1, p2); }
  void m94(String p0, Blob p1, Blob p2, Blob p3) { System.Crypto.encryptWithManagedIV(p0, p1, p2, p3); }
  void m95(String p0, Blob p1, Blob p2, Blob p3, Integer p4) { System.Crypto.encryptWithManagedIV(p0, p1, p2, p3, p4); }
  void m96(Long p0, Blob p1, Blob p2, Blob p3) { System.Crypto.encryptWithManagedIV(p0, p1, p2, p3); }
  void m97(String p0, Blob p1, Blob p2) { System.Crypto.decryptWithManagedIV(p0, p1, p2); }
  void m98(String p0, Blob p1, Blob p2, Integer p3) { System.Crypto.decryptWithManagedIV(p0, p1, p2, p3); }
  void m99(String p0, Blob p1) { System.Crypto.decryptWithManagedIV(p0, p1); }
  void m100(Long p0, Blob p1, Blob p2) { System.Crypto.decryptWithManagedIV(p0, p1, p2); }
  void m101(Double p0, Blob p1, Blob p2) { System.Crypto.decryptWithManagedIV(p0, p1, p2); }
  void m102(String p0, Blob p1, Blob p2, Blob p3) { System.Crypto.decryptWithManagedIV(p0, p1, p2, p3); }
  void m103(String p0, Blob p1, Blob p2, Blob p3, Integer p4) { System.Crypto.decryptWithManagedIV(p0, p1, p2, p3, p4); }
  void m104(Long p0, Blob p1, Blob p2, Blob p3) { System.Crypto.decryptWithManagedIV(p0, p1, p2, p3); }
  void m105(String p0, Blob p1, Blob p2) { System.Crypto.sign(p0, p1, p2); }
  void m106(String p0, Blob p1, Blob p2, Integer p3) { System.Crypto.sign(p0, p1, p2, p3); }
  void m107(String p0, Blob p1) { System.Crypto.sign(p0, p1); }
  void m108(Long p0, Blob p1, Blob p2) { System.Crypto.sign(p0, p1, p2); }
  void m109(Double p0, Blob p1, Blob p2) { System.Crypto.sign(p0, p1, p2); }
  void m110(String p0, Blob p1, Blob p2, Blob p3) { System.Crypto.verify(p0, p1, p2, p3); }
  void m111(String p0, Blob p1, Blob p2, Blob p3, Integer p4) { System.Crypto.verify(p0, p1, p2, p3, p4); }
  void m112(String p0, Blob p1, Blob p2) { System.Crypto.verify(p0, p1, p2); }
  void m113(Long p0, Blob p1, Blob p2, Blob p3) { System.Crypto.verify(p0, p1, p2, p3); }
  void m114(Double p0, Blob p1, Blob p2, Blob p3) { System.Crypto.verify(p0, p1, p2, p3); }
  void m115(String p0, Blob p1, Blob p2) { System.Crypto.verify(p0, p1, p2, null); }
  void m116(String p0, Blob p1, Blob p2, String p3, Integer p4) { System.Crypto.verify(p0, p1, p2, p3, p4); }
  void m117() { System.Crypto.getRandomLong(); }
  void m118(Integer p0) { System.Crypto.getRandomLong(p0); }
  void m119(Database.Cursor v) { v.getNumRecords(); }
  void m120(Database.Cursor v, Integer p0) { v.getNumRecords(p0); }
  void m121(Database.Cursor v, Integer p0, Integer p1) { v.fetch(p0, p1); }
  void m122(Database.Cursor v, Integer p0, Integer p1, Integer p2) { v.fetch(p0, p1, p2); }
  void m123(Database.Cursor v, Integer p0) { v.fetch(p0); }
  void m124(Database.Cursor v, Long p0, Integer p1) { v.fetch(p0, p1); }
  void m125(Database.Cursor v, Double p0, Integer p1) { v.fetch(p0, p1); }
  void m126(Database.PaginationCursor v) { v.getNumRecords(); }
  void m127(Database.PaginationCursor v, Integer p0) { v.getNumRecords(p0); }
  void m128(Database.PaginationCursor v, Integer p0, Integer p1) { v.fetchPage(p0, p1); }
  void m129(Database.PaginationCursor v, Integer p0, Integer p1, Integer p2) { v.fetchPage(p0, p1, p2); }
  void m130(Database.PaginationCursor v, Integer p0) { v.fetchPage(p0); }
  void m131(Database.PaginationCursor v, Long p0, Integer p1) { v.fetchPage(p0, p1); }
  void m132(Database.PaginationCursor v, Double p0, Integer p1) { v.fetchPage(p0, p1); }
  void m133(Database.CursorFetchResult v) { v.getRecords(); }
  void m134(Database.CursorFetchResult v, Integer p0) { v.getRecords(p0); }
  void m135(Database.CursorFetchResult v) { v.getNextIndex(); }
  void m136(Database.CursorFetchResult v, Integer p0) { v.getNextIndex(p0); }
  void m137(Database.CursorFetchResult v) { v.getNumDeletedRecords(); }
  void m138(Database.CursorFetchResult v, Integer p0) { v.getNumDeletedRecords(p0); }
  void m139(String p0) { Database.getCursor(p0); }
  void m140(String p0, Integer p1) { Database.getCursor(p0, p1); }
  void m141() { Database.getCursor(); }
  void m142(Long p0) { Database.getCursor(p0); }
  void m143(String p0, System.AccessLevel p1, Integer p2) { Database.getCursor(p0, p1, p2); }
  void m144(Long p0, System.AccessLevel p1) { Database.getCursor(p0, p1); }
  void m145(Double p0, System.AccessLevel p1) { Database.getCursor(p0, p1); }
  void m146(String p0) { Database.getPaginationCursor(p0); }
  void m147(String p0, Integer p1) { Database.getPaginationCursor(p0, p1); }
  void m148() { Database.getPaginationCursor(); }
  void m149(Long p0) { Database.getPaginationCursor(p0); }
  void m150(String p0, System.AccessLevel p1, Integer p2) { Database.getPaginationCursor(p0, p1, p2); }
  void m151(Long p0, System.AccessLevel p1) { Database.getPaginationCursor(p0, p1); }
  void m152(Double p0, System.AccessLevel p1) { Database.getPaginationCursor(p0, p1); }
  void m153(String p0, Map<String,Object> p1, System.AccessLevel p2) { Database.getCursorWithBinds(p0, p1, p2); }
  void m154(String p0, Map<String,Object> p1, System.AccessLevel p2, Integer p3) { Database.getCursorWithBinds(p0, p1, p2, p3); }
  void m155(String p0, Map<String,Object> p1) { Database.getCursorWithBinds(p0, p1); }
  void m156(Long p0, Map<String,Object> p1, System.AccessLevel p2) { Database.getCursorWithBinds(p0, p1, p2); }
  void m157(Double p0, Map<String,Object> p1, System.AccessLevel p2) { Database.getCursorWithBinds(p0, p1, p2); }
  void m158(String p0, Map<String, Object> p1, System.AccessLevel p2, Integer p3) { Database.getCursorWithBinds(p0, p1, p2, p3); }
  void m159(String p0, Map<String, Object> p1) { Database.getCursorWithBinds(p0, p1); }
  void m160(String p0, Map<String,Object> p1, System.AccessLevel p2) { Database.getPaginationCursorWithBinds(p0, p1, p2); }
  void m161(String p0, Map<String,Object> p1, System.AccessLevel p2, Integer p3) { Database.getPaginationCursorWithBinds(p0, p1, p2, p3); }
  void m162(String p0, Map<String,Object> p1) { Database.getPaginationCursorWithBinds(p0, p1); }
  void m163(Long p0, Map<String,Object> p1, System.AccessLevel p2) { Database.getPaginationCursorWithBinds(p0, p1, p2); }
  void m164(Double p0, Map<String,Object> p1, System.AccessLevel p2) { Database.getPaginationCursorWithBinds(p0, p1, p2); }
  void m165(String p0, Map<String, Object> p1, System.AccessLevel p2, Integer p3) { Database.getPaginationCursorWithBinds(p0, p1, p2, p3); }
  void m166(String p0, Map<String, Object> p1) { Database.getPaginationCursorWithBinds(p0, p1); }
  void m167(String p0) { dataweave.Script.createScript(p0); }
  void m168(String p0, Integer p1) { dataweave.Script.createScript(p0, p1); }
  void m169() { dataweave.Script.createScript(); }
  void m170(Long p0) { dataweave.Script.createScript(p0); }
  void m171(String p0, String p1) { dataweave.Script.createScript(p0, p1); }
  void m172(String p0, String p1, Integer p2) { dataweave.Script.createScript(p0, p1, p2); }
  void m173(Long p0, String p1) { dataweave.Script.createScript(p0, p1); }
  void m174(dataweave.Script v, Map<String,Object> p0) { v.execute(p0); }
  void m175(dataweave.Script v, Map<String,Object> p0, Integer p1) { v.execute(p0, p1); }
  void m176(dataweave.Script v, Long p0) { v.execute(p0); }
  void m177(dataweave.Script v, Double p0) { v.execute(p0); }
  void m178(dataweave.Result v) { v.getValue(); }
  void m179(dataweave.Result v, Integer p0) { v.getValue(p0); }
  void m180(dataweave.Result v) { v.getValueAsString(); }
  void m181(dataweave.Result v, Integer p0) { v.getValueAsString(p0); }
  void m182(Database.QueryLocatorIterator v) { v.hasNext(); }
  void m183(Database.QueryLocatorIterator v, Integer p0) { v.hasNext(p0); }
  void m184(Database.QueryLocatorIterator v) { v.next(); }
  void m185(Database.QueryLocatorIterator v, Integer p0) { v.next(p0); }
  void m186(Database.QueryLocator v) { v.iterator(); }
  void m187(Database.QueryLocator v, Integer p0) { v.iterator(p0); }
  void m188(Database.QueryLocator v) { v.getQuery(); }
  void m189(Database.QueryLocator v, Integer p0) { v.getQuery(p0); }
  void m190(SObject p0, Boolean p1, System.AccessLevel p2) { Database.insert(p0, p1, p2); }
  void m191(SObject p0, Boolean p1, System.AccessLevel p2, Integer p3) { Database.insert(p0, p1, p2, p3); }
  void m192(SObject p0, Boolean p1) { Database.insert(p0, p1); }
  void m193(Boolean p1, System.AccessLevel p2) { Database.insert(null, p1, p2); }
  void m194(Long p0, Boolean p1, System.AccessLevel p2) { Database.insert(p0, p1, p2); }
  void m195(Double p0, Boolean p1, System.AccessLevel p2) { Database.insert(p0, p1, p2); }
  void m196(List<SObject> p0, Boolean p1, System.AccessLevel p2, Integer p3) { Database.insert(p0, p1, p2, p3); }
  void m197(SObject p0) { Database.insert(p0); }
  void m198(System.AccessLevel p1) { Database.insert(null, p1); }
  void m199(Long p0, System.AccessLevel p1) { Database.insert(p0, p1); }
}
// next class
public class Sb_Nb_Call_3C {
  void m0(Double p0, System.AccessLevel p1) { Database.insert(p0, p1); }
  void m1() { Database.insert(); }
  void m2() { Database.insert(null); }
  void m3(Long p0) { Database.insert(p0); }
  void m4(SObject p0, Boolean p1, System.AccessLevel p2) { Database.update(p0, p1, p2); }
  void m5(SObject p0, Boolean p1, System.AccessLevel p2, Integer p3) { Database.update(p0, p1, p2, p3); }
  void m6(SObject p0, Boolean p1) { Database.update(p0, p1); }
  void m7(Boolean p1, System.AccessLevel p2) { Database.update(null, p1, p2); }
  void m8(Long p0, Boolean p1, System.AccessLevel p2) { Database.update(p0, p1, p2); }
  void m9(Double p0, Boolean p1, System.AccessLevel p2) { Database.update(p0, p1, p2); }
  void m10(List<SObject> p0, Boolean p1, System.AccessLevel p2, Integer p3) { Database.update(p0, p1, p2, p3); }
  void m11(SObject p0) { Database.update(p0); }
  void m12(System.AccessLevel p1) { Database.update(null, p1); }
  void m13(Long p0, System.AccessLevel p1) { Database.update(p0, p1); }
  void m14(Double p0, System.AccessLevel p1) { Database.update(p0, p1); }
  void m15() { Database.update(); }
  void m16() { Database.update(null); }
  void m17(Long p0) { Database.update(p0); }
  void m18(SObject p0, Boolean p1, System.AccessLevel p2) { Database.upsert(p0, p1, p2); }
  void m19(SObject p0, Boolean p1, System.AccessLevel p2, Integer p3) { Database.upsert(p0, p1, p2, p3); }
  void m20(SObject p0, Boolean p1) { Database.upsert(p0, p1); }
  void m21(Boolean p1, System.AccessLevel p2) { Database.upsert(null, p1, p2); }
  void m22(Long p0, Boolean p1, System.AccessLevel p2) { Database.upsert(p0, p1, p2); }
  void m23(Double p0, Boolean p1, System.AccessLevel p2) { Database.upsert(p0, p1, p2); }
  void m24(List<SObject> p0, Boolean p1, System.AccessLevel p2, Integer p3) { Database.upsert(p0, p1, p2, p3); }
  void m25(SObject p0) { Database.upsert(p0); }
  void m26(System.AccessLevel p1) { Database.upsert(null, p1); }
  void m27(Long p0, System.AccessLevel p1) { Database.upsert(p0, p1); }
  void m28(Double p0, System.AccessLevel p1) { Database.upsert(p0, p1); }
  void m29() { Database.upsert(); }
  void m30() { Database.upsert(null); }
  void m31(Long p0) { Database.upsert(p0); }
  void m32(List<SObject> p0, Schema.SObjectField p1, Boolean p2, System.AccessLevel p3) { Database.upsert(p0, p1, p2, p3); }
  void m33(List<SObject> p0, Schema.SObjectField p1, Boolean p2, System.AccessLevel p3, Integer p4) { Database.upsert(p0, p1, p2, p3, p4); }
  void m34(Schema.SObjectField p1, Boolean p2, System.AccessLevel p3) { Database.upsert(null, p1, p2, p3); }
  void m35(SObject p0, Schema.SObjectField p1, Boolean p2, System.AccessLevel p3, Integer p4) { Database.upsert(p0, p1, p2, p3, p4); }
  void m36(SObject p0, Boolean p1, System.AccessLevel p2) { Database.delete(p0, p1, p2); }
  void m37(SObject p0, Boolean p1, System.AccessLevel p2, Integer p3) { Database.delete(p0, p1, p2, p3); }
  void m38(SObject p0, Boolean p1) { Database.delete(p0, p1); }
  void m39(Boolean p1, System.AccessLevel p2) { Database.delete(null, p1, p2); }
  void m40(Long p0, Boolean p1, System.AccessLevel p2) { Database.delete(p0, p1, p2); }
  void m41(Double p0, Boolean p1, System.AccessLevel p2) { Database.delete(p0, p1, p2); }
  void m42(List<SObject> p0, Boolean p1, System.AccessLevel p2, Integer p3) { Database.delete(p0, p1, p2, p3); }
  void m43(SObject p0) { Database.delete(p0); }
  void m44(Long p0, System.AccessLevel p1) { Database.delete(p0, p1); }
  void m45(Double p0, System.AccessLevel p1) { Database.delete(p0, p1); }
  void m46(SObject p0) { Database.delete(p0, null); }
  void m47() { Database.delete(); }
  void m48(Long p0) { Database.delete(p0); }
  void m49(String p0) { Database.getQueryLocator(p0); }
  void m50(String p0, Integer p1) { Database.getQueryLocator(p0, p1); }
  void m51() { Database.getQueryLocator(); }
  void m52() { Database.getQueryLocator(null); }
  void m53(Long p0) { Database.getQueryLocator(p0); }
  void m54(List<Account> p0) { Database.getQueryLocator(p0); }
  void m55(List<SObject> p0, Integer p1) { Database.getQueryLocator(p0, p1); }
  void m56(String p0, System.AccessLevel p1) { Database.getQueryLocator(p0, p1); }
  void m57(String p0, System.AccessLevel p1, Integer p2) { Database.getQueryLocator(p0, p1, p2); }
  void m58(System.AccessLevel p1) { Database.getQueryLocator(null, p1); }
  void m59(List<SObject> p0, System.AccessLevel p1, Integer p2) { Database.getQueryLocator(p0, p1, p2); }
  void m60(String p0, Map<String,Object> p1, System.AccessLevel p2) { Database.getQueryLocatorWithBinds(p0, p1, p2); }
  void m61(String p0, Map<String,Object> p1, System.AccessLevel p2, Integer p3) { Database.getQueryLocatorWithBinds(p0, p1, p2, p3); }
  void m62(String p0, Map<String,Object> p1) { Database.getQueryLocatorWithBinds(p0, p1); }
  void m63(Long p0, Map<String,Object> p1, System.AccessLevel p2) { Database.getQueryLocatorWithBinds(p0, p1, p2); }
  void m64(Double p0, Map<String,Object> p1, System.AccessLevel p2) { Database.getQueryLocatorWithBinds(p0, p1, p2); }
  void m65(String p0, Map<String, Object> p1, System.AccessLevel p2, Integer p3) { Database.getQueryLocatorWithBinds(p0, p1, p2, p3); }
  void m66(String p0, Map<String, Object> p1) { Database.getQueryLocatorWithBinds(p0, p1); }
  void m67(SObject p0) { System.Database.insert(p0); }
  void m68(SObject p0, Integer p1) { System.Database.insert(p0, p1); }
  void m69() { System.Database.insert(); }
  void m70() { System.Database.insert(null); }
  void m71(Long p0) { System.Database.insert(p0); }
  void m72(SObject p0, Boolean p1) { System.Database.insert(p0, p1); }
  void m73(SObject p0, Boolean p1, Integer p2) { System.Database.insert(p0, p1, p2); }
  void m74(Boolean p1) { System.Database.insert(null, p1); }
  void m75(Long p0, Boolean p1) { System.Database.insert(p0, p1); }
  void m76(List<SObject> p0, Boolean p1, Integer p2) { System.Database.insert(p0, p1, p2); }
  void m77(List<SObject> p0, Boolean p1, System.AccessLevel p2) { System.Database.insert(p0, p1, p2); }
  void m78(List<SObject> p0, Boolean p1, System.AccessLevel p2, Integer p3) { System.Database.insert(p0, p1, p2, p3); }
  void m79(Boolean p1, System.AccessLevel p2) { System.Database.insert(null, p1, p2); }
  void m80(List<SObject> p0, Database.DMLOptions p1, System.AccessLevel p2, Integer p3) { System.Database.insert(p0, p1, p2, p3); }
  void m81(SObject p0) { System.Database.update(p0); }
  void m82(SObject p0, Integer p1) { System.Database.update(p0, p1); }
  void m83() { System.Database.update(); }
  void m84() { System.Database.update(null); }
  void m85(Long p0) { System.Database.update(p0); }
  void m86(SObject p0, Boolean p1, Integer p2) { System.Database.update(p0, p1, p2); }
  void m87(Boolean p1) { System.Database.update(null, p1); }
  void m88(Long p0, Boolean p1) { System.Database.update(p0, p1); }
  void m89(Double p0, Boolean p1) { System.Database.update(p0, p1); }
  void m90(List<SObject> p0, Boolean p1, Integer p2) { System.Database.update(p0, p1, p2); }
  void m91(List<SObject> p0, Boolean p1, System.AccessLevel p2) { System.Database.update(p0, p1, p2); }
  void m92(List<SObject> p0, Boolean p1, System.AccessLevel p2, Integer p3) { System.Database.update(p0, p1, p2, p3); }
  void m93(Boolean p1, System.AccessLevel p2) { System.Database.update(null, p1, p2); }
  void m94(List<SObject> p0, Database.DMLOptions p1, System.AccessLevel p2, Integer p3) { System.Database.update(p0, p1, p2, p3); }
  void m95(SObject p0) { System.Database.upsert(p0); }
  void m96(SObject p0, Integer p1) { System.Database.upsert(p0, p1); }
  void m97() { System.Database.upsert(); }
  void m98() { System.Database.upsert(null); }
  void m99(Long p0) { System.Database.upsert(p0); }
  void m100(SObject p0, Boolean p1) { System.Database.upsert(p0, p1); }
  void m101(SObject p0, Boolean p1, Integer p2) { System.Database.upsert(p0, p1, p2); }
  void m102(Boolean p1) { System.Database.upsert(null, p1); }
  void m103(Long p0, Boolean p1) { System.Database.upsert(p0, p1); }
  void m104(List<SObject> p0, Boolean p1, Integer p2) { System.Database.upsert(p0, p1, p2); }
  void m105(List<SObject> p0, Boolean p1, System.AccessLevel p2) { System.Database.upsert(p0, p1, p2); }
  void m106(List<SObject> p0, Boolean p1, System.AccessLevel p2, Integer p3) { System.Database.upsert(p0, p1, p2, p3); }
  void m107(Boolean p1, System.AccessLevel p2) { System.Database.upsert(null, p1, p2); }
  void m108(List<SObject> p0, Schema.SObjectField p1, System.AccessLevel p2, Integer p3) { System.Database.upsert(p0, p1, p2, p3); }
  void m109(List<SObject> p0, Schema.SObjectField p1, Boolean p2, System.AccessLevel p3) { System.Database.upsert(p0, p1, p2, p3); }
  void m110(List<SObject> p0, Schema.SObjectField p1, Boolean p2, System.AccessLevel p3, Integer p4) { System.Database.upsert(p0, p1, p2, p3, p4); }
  void m111(Schema.SObjectField p1, Boolean p2, System.AccessLevel p3) { System.Database.upsert(null, p1, p2, p3); }
  void m112(SObject p0, Schema.SObjectField p1, Boolean p2, System.AccessLevel p3, Integer p4) { System.Database.upsert(p0, p1, p2, p3, p4); }
  void m113(SObject p0) { System.Database.delete(p0); }
  void m114(SObject p0, Integer p1) { System.Database.delete(p0, p1); }
  void m115() { System.Database.delete(); }
  void m116(Long p0) { System.Database.delete(p0); }
  void m117(SObject p0, Boolean p1) { System.Database.delete(p0, p1); }
  void m118(SObject p0, Boolean p1, Integer p2) { System.Database.delete(p0, p1, p2); }
  void m119(Long p0, Boolean p1) { System.Database.delete(p0, p1); }
  void m120(SObject p0) { System.Database.delete(p0, null); }
  void m121(List<SObject> p0, Boolean p1, Integer p2) { System.Database.delete(p0, p1, p2); }
  void m122(Id p0, Boolean p1, System.AccessLevel p2) { System.Database.delete(p0, p1, p2); }
  void m123(Id p0, Boolean p1, System.AccessLevel p2, Integer p3) { System.Database.delete(p0, p1, p2, p3); }
  void m124(Boolean p1, System.AccessLevel p2) { System.Database.delete(null, p1, p2); }
  void m125(List<Id> p0, Boolean p1, System.AccessLevel p2, Integer p3) { System.Database.delete(p0, p1, p2, p3); }
  void m126(String p0) { System.Database.query(p0); }
  void m127(String p0, Integer p1) { System.Database.query(p0, p1); }
  void m128() { System.Database.query(); }
  void m129(Long p0) { System.Database.query(p0); }
  void m130(String p0, System.AccessLevel p1) { System.Database.query(p0, p1); }
  void m131(String p0, System.AccessLevel p1, Integer p2) { System.Database.query(p0, p1, p2); }
  void m132(Long p0, System.AccessLevel p1) { System.Database.query(p0, p1); }
  void m133(String p0, Map<String,Object> p1, System.AccessLevel p2) { System.Database.queryWithBinds(p0, p1, p2); }
  void m134(String p0, Map<String,Object> p1, System.AccessLevel p2, Integer p3) { System.Database.queryWithBinds(p0, p1, p2, p3); }
  void m135(String p0, Map<String,Object> p1) { System.Database.queryWithBinds(p0, p1); }
  void m136(Long p0, Map<String,Object> p1, System.AccessLevel p2) { System.Database.queryWithBinds(p0, p1, p2); }
  void m137(Double p0, Map<String,Object> p1, System.AccessLevel p2) { System.Database.queryWithBinds(p0, p1, p2); }
  void m138(String p0, Map<String, Object> p1, System.AccessLevel p2, Integer p3) { System.Database.queryWithBinds(p0, p1, p2, p3); }
  void m139(String p0, Map<String, Object> p1) { System.Database.queryWithBinds(p0, p1); }
  void m140(String p0) { System.Database.countQuery(p0); }
  void m141(String p0, Integer p1) { System.Database.countQuery(p0, p1); }
  void m142() { System.Database.countQuery(); }
  void m143(Long p0) { System.Database.countQuery(p0); }
  void m144(String p0, System.AccessLevel p1) { System.Database.countQuery(p0, p1); }
  void m145(String p0, System.AccessLevel p1, Integer p2) { System.Database.countQuery(p0, p1, p2); }
  void m146(Long p0, System.AccessLevel p1) { System.Database.countQuery(p0, p1); }
  void m147(String p0, Map<String,Object> p1, System.AccessLevel p2) { System.Database.countQueryWithBinds(p0, p1, p2); }
  void m148(String p0, Map<String,Object> p1, System.AccessLevel p2, Integer p3) { System.Database.countQueryWithBinds(p0, p1, p2, p3); }
  void m149(String p0, Map<String,Object> p1) { System.Database.countQueryWithBinds(p0, p1); }
  void m150(Long p0, Map<String,Object> p1, System.AccessLevel p2) { System.Database.countQueryWithBinds(p0, p1, p2); }
  void m151(Double p0, Map<String,Object> p1, System.AccessLevel p2) { System.Database.countQueryWithBinds(p0, p1, p2); }
  void m152(String p0, Map<String, Object> p1, System.AccessLevel p2, Integer p3) { System.Database.countQueryWithBinds(p0, p1, p2, p3); }
  void m153(String p0, Map<String, Object> p1) { System.Database.countQueryWithBinds(p0, p1); }
  void m154() { System.Database.setSavepoint(); }
  void m155(Integer p0) { System.Database.setSavepoint(p0); }
  void m156(Savepoint p0) { System.Database.releaseSavepoint(p0); }
  void m157(Savepoint p0, Integer p1) { System.Database.releaseSavepoint(p0, p1); }
  void m158() { System.Database.releaseSavepoint(); }
  void m159(Long p0) { System.Database.releaseSavepoint(p0); }
  void m160(System.SavePoint p0, Integer p1) { System.Database.releaseSavepoint(p0, p1); }
  void m161(Savepoint p0) { System.Database.rollback(p0); }
  void m162(Savepoint p0, Integer p1) { System.Database.rollback(p0, p1); }
  void m163() { System.Database.rollback(); }
  void m164(Long p0) { System.Database.rollback(p0); }
  void m165(System.SavePoint p0, Integer p1) { System.Database.rollback(p0, p1); }
  void m166() { System.Limits.getDmlStatements(); }
  void m167(Integer p0) { System.Limits.getDmlStatements(p0); }
  void m168() { System.Limits.getDmlRows(); }
  void m169(Integer p0) { System.Limits.getDmlRows(p0); }
  void m170() { System.Limits.getQueries(); }
  void m171(Integer p0) { System.Limits.getQueries(p0); }
  void m172() { System.Limits.getQueryRows(); }
  void m173(Integer p0) { System.Limits.getQueryRows(p0); }
  void m174() { System.Limits.getQueryLocatorRows(); }
  void m175(Integer p0) { System.Limits.getQueryLocatorRows(p0); }
  void m176() { System.Limits.getPublishImmediateDML(); }
  void m177(Integer p0) { System.Limits.getPublishImmediateDML(p0); }
  void m178() { System.Limits.getSoslQueries(); }
  void m179(Integer p0) { System.Limits.getSoslQueries(p0); }
  void m180() { System.Limits.getAsyncCalls(); }
  void m181(Integer p0) { System.Limits.getAsyncCalls(p0); }
  void m182() { System.Limits.getFutureCalls(); }
  void m183(Integer p0) { System.Limits.getFutureCalls(p0); }
  void m184() { System.Limits.getApexCursors(); }
  void m185(Integer p0) { System.Limits.getApexCursors(p0); }
  void m186() { System.Limits.getApexCursorRows(); }
  void m187(Integer p0) { System.Limits.getApexCursorRows(p0); }
  void m188() { System.Limits.getFetchCallsOnApexCursor(); }
  void m189(Integer p0) { System.Limits.getFetchCallsOnApexCursor(p0); }
  void m190() { System.Limits.getApexPaginationCursors(); }
  void m191(Integer p0) { System.Limits.getApexPaginationCursors(p0); }
  void m192() { System.Limits.getApexPaginationCursorRows(); }
  void m193(Integer p0) { System.Limits.getApexPaginationCursorRows(p0); }
  void m194() { System.Limits.getLimitDmlStatements(); }
  void m195(Integer p0) { System.Limits.getLimitDmlStatements(p0); }
  void m196() { System.Limits.getLimitDmlRows(); }
  void m197(Integer p0) { System.Limits.getLimitDmlRows(p0); }
  void m198() { System.Limits.getLimitQueries(); }
  void m199(Integer p0) { System.Limits.getLimitQueries(p0); }
}
// next class
public class Sb_Nb_Call_4C {
  void m0() { System.Limits.getLimitQueryRows(); }
  void m1(Integer p0) { System.Limits.getLimitQueryRows(p0); }
  void m2() { System.Limits.getLimitQueryLocatorRows(); }
  void m3(Integer p0) { System.Limits.getLimitQueryLocatorRows(p0); }
  void m4() { System.Limits.getLimitPublishImmediateDML(); }
  void m5(Integer p0) { System.Limits.getLimitPublishImmediateDML(p0); }
  void m6() { System.Limits.getLimitSoslQueries(); }
  void m7(Integer p0) { System.Limits.getLimitSoslQueries(p0); }
  void m8() { System.Limits.getLimitAsyncCalls(); }
  void m9(Integer p0) { System.Limits.getLimitAsyncCalls(p0); }
  void m10() { System.Limits.getLimitFutureCalls(); }
  void m11(Integer p0) { System.Limits.getLimitFutureCalls(p0); }
  void m12() { System.Limits.getLimitApexCursors(); }
  void m13(Integer p0) { System.Limits.getLimitApexCursors(p0); }
  void m14() { System.Limits.getLimitApexCursorRows(); }
  void m15(Integer p0) { System.Limits.getLimitApexCursorRows(p0); }
  void m16() { System.Limits.getLimitFetchCallsOnApexCursor(); }
  void m17(Integer p0) { System.Limits.getLimitFetchCallsOnApexCursor(p0); }
  void m18() { System.Limits.getLimitApexPaginationCursors(); }
  void m19(Integer p0) { System.Limits.getLimitApexPaginationCursors(p0); }
  void m20() { System.Limits.getLimitApexPaginationCursorRows(); }
  void m21(Integer p0) { System.Limits.getLimitApexPaginationCursorRows(p0); }
  void m22() { System.Limits.getLimitAggregateQueries(); }
  void m23(Integer p0) { System.Limits.getLimitAggregateQueries(p0); }
  void m24() { System.Limits.getLimitMobilePushApexCalls(); }
  void m25(Integer p0) { System.Limits.getLimitMobilePushApexCalls(p0); }
  void m26() { System.Limits.getLimitCpuTime(); }
  void m27(Integer p0) { System.Limits.getLimitCpuTime(p0); }
  void m28() { System.Limits.getLimitHeapSize(); }
  void m29(Integer p0) { System.Limits.getLimitHeapSize(p0); }
  void m30() { System.Limits.getAggregateQueries(); }
  void m31(Integer p0) { System.Limits.getAggregateQueries(p0); }
  void m32() { System.Limits.getMobilePushApexCalls(); }
  void m33(Integer p0) { System.Limits.getMobilePushApexCalls(p0); }
  void m34() { System.Limits.getDatabaseTime(); }
  void m35(Integer p0) { System.Limits.getDatabaseTime(p0); }
  void m36() { System.Limits.getLimitDatabaseTime(); }
  void m37(Integer p0) { System.Limits.getLimitDatabaseTime(p0); }
  void m38() { System.Limits.getCpuTime(); }
  void m39(Integer p0) { System.Limits.getCpuTime(p0); }
  void m40() { System.Limits.getHeapSize(); }
  void m41(Integer p0) { System.Limits.getHeapSize(p0); }
  void m42(Database.SaveResult v) { v.getId(); }
  void m43(Database.SaveResult v, Integer p0) { v.getId(p0); }
  void m44(Database.SaveResult v) { v.isSuccess(); }
  void m45(Database.SaveResult v, Integer p0) { v.isSuccess(p0); }
  void m46(Database.SaveResult v) { v.getErrors(); }
  void m47(Database.SaveResult v, Integer p0) { v.getErrors(p0); }
  void m48(Database.SaveResult v) { v.toString(); }
  void m49(Database.SaveResult v, Integer p0) { v.toString(p0); }
  void m50(Database.UpsertResult v) { v.getId(); }
  void m51(Database.UpsertResult v, Integer p0) { v.getId(p0); }
  void m52(Database.UpsertResult v) { v.isSuccess(); }
  void m53(Database.UpsertResult v, Integer p0) { v.isSuccess(p0); }
  void m54(Database.UpsertResult v) { v.getErrors(); }
  void m55(Database.UpsertResult v, Integer p0) { v.getErrors(p0); }
  void m56(Database.UpsertResult v) { v.isCreated(); }
  void m57(Database.UpsertResult v, Integer p0) { v.isCreated(p0); }
  void m58(Database.DeleteResult v) { v.getId(); }
  void m59(Database.DeleteResult v, Integer p0) { v.getId(p0); }
  void m60(Database.DeleteResult v) { v.isSuccess(); }
  void m61(Database.DeleteResult v, Integer p0) { v.isSuccess(p0); }
  void m62(Database.DeleteResult v) { v.getErrors(); }
  void m63(Database.DeleteResult v, Integer p0) { v.getErrors(p0); }
  void m64(Database.Error v) { v.getFields(); }
  void m65(Database.Error v, Integer p0) { v.getFields(p0); }
  void m66(Database.Error v) { v.getMessage(); }
  void m67(Database.Error v, Integer p0) { v.getMessage(p0); }
  void m68(Database.Error v) { v.getStatusCode(); }
  void m69(Database.Error v, Integer p0) { v.getStatusCode(p0); }
  void m70(Database.Error v) { v.toString(); }
  void m71(Database.Error v, Integer p0) { v.toString(p0); }
  void m72(System.StatusCode v) { v.toString(); }
  void m73(System.StatusCode v, Integer p0) { v.toString(p0); }
  void m74(System.StatusCode v) { v.name(); }
  void m75(System.StatusCode v, Integer p0) { v.name(p0); }
  void m76(System.StatusCode v, Object p0) { v.equals(p0); }
  void m77(System.StatusCode v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m78(System.StatusCode v) { v.equals(); }
  void m79(System.StatusCode v) { v.hashCode(); }
  void m80(System.StatusCode v, Integer p0) { v.hashCode(p0); }
  void m81(Database.EmptyRecycleBinResult v) { v.isSuccess(); }
  void m82(Database.EmptyRecycleBinResult v, Integer p0) { v.isSuccess(p0); }
  void m83(Database.EmptyRecycleBinResult v) { v.getErrors(); }
  void m84(Database.EmptyRecycleBinResult v, Integer p0) { v.getErrors(p0); }
  void m85(Database.EmptyRecycleBinResult v) { v.getId(); }
  void m86(Database.EmptyRecycleBinResult v, Integer p0) { v.getId(p0); }
  void m87(Database.MergeResult v) { v.isSuccess(); }
  void m88(Database.MergeResult v, Integer p0) { v.isSuccess(p0); }
  void m89(Database.MergeResult v) { v.getErrors(); }
  void m90(Database.MergeResult v, Integer p0) { v.getErrors(p0); }
  void m91(Database.MergeResult v) { v.getId(); }
  void m92(Database.MergeResult v, Integer p0) { v.getId(p0); }
  void m93(Database.MergeResult v) { v.getMergedRecordIds(); }
  void m94(Database.MergeResult v, Integer p0) { v.getMergedRecordIds(p0); }
  void m95(Database.MergeResult v) { v.getUpdatedRelatedIds(); }
  void m96(Database.MergeResult v, Integer p0) { v.getUpdatedRelatedIds(p0); }
  void m97(Database.LeadConvertResult v) { v.isSuccess(); }
  void m98(Database.LeadConvertResult v, Integer p0) { v.isSuccess(p0); }
  void m99(Database.LeadConvertResult v) { v.getErrors(); }
  void m100(Database.LeadConvertResult v, Integer p0) { v.getErrors(p0); }
  void m101(Database.LeadConvertResult v) { v.getLeadId(); }
  void m102(Database.LeadConvertResult v, Integer p0) { v.getLeadId(p0); }
  void m103(Database.LeadConvertResult v) { v.getAccountId(); }
  void m104(Database.LeadConvertResult v, Integer p0) { v.getAccountId(p0); }
  void m105(Database.LeadConvertResult v) { v.getContactId(); }
  void m106(Database.LeadConvertResult v, Integer p0) { v.getContactId(p0); }
  void m107(Database.LeadConvertResult v) { v.getOpportunityId(); }
  void m108(Database.LeadConvertResult v, Integer p0) { v.getOpportunityId(p0); }
  void m109(Database.LeadConvertResult v) { v.getRelatedPersonAccountId(); }
  void m110(Database.LeadConvertResult v, Integer p0) { v.getRelatedPersonAccountId(p0); }
  void m111(Integer p0, Integer p1, Integer p2) { Date.newInstance(p0, p1, p2); }
  void m112(Integer p0, Integer p1, Integer p2, Integer p3) { Date.newInstance(p0, p1, p2, p3); }
  void m113(Integer p0, Integer p1) { Date.newInstance(p0, p1); }
  void m114(Long p0, Integer p1, Integer p2) { Date.newInstance(p0, p1, p2); }
  void m115(Double p0, Integer p1, Integer p2) { Date.newInstance(p0, p1, p2); }
  void m116(String p0) { Date.parse(p0); }
  void m117(String p0, Integer p1) { Date.parse(p0, p1); }
  void m118() { Date.parse(); }
  void m119(Long p0) { Date.parse(p0); }
  void m120(String p0) { Date.valueOf(p0); }
  void m121(String p0, Integer p1) { Date.valueOf(p0, p1); }
  void m122() { Date.valueOf(); }
  void m123(Object p0, Integer p1) { Date.valueOf(p0, p1); }
  void m124() { Date.today(); }
  void m125(Integer p0) { Date.today(p0); }
  void m126(Integer p0) { Date.isLeapYear(p0); }
  void m127(Integer p0, Integer p1) { Date.isLeapYear(p0, p1); }
  void m128() { Date.isLeapYear(); }
  void m129(Long p0) { Date.isLeapYear(p0); }
  void m130(Integer p0, Integer p1) { Date.daysInMonth(p0, p1); }
  void m131(Integer p0, Integer p1, Integer p2) { Date.daysInMonth(p0, p1, p2); }
  void m132(Integer p0) { Date.daysInMonth(p0); }
  void m133(Long p0, Integer p1) { Date.daysInMonth(p0, p1); }
  void m134(Double p0, Integer p1) { Date.daysInMonth(p0, p1); }
  void m135(Date v, Object p0) { v.equals(p0); }
  void m136(Date v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m137(Date v) { v.equals(); }
  void m138(Date v) { v.hashCode(); }
  void m139(Date v, Integer p0) { v.hashCode(p0); }
  void m140(Date v) { v.toString(); }
  void m141(Date v, Integer p0) { v.toString(p0); }
  void m142(Date v, Integer p0) { v.addDays(p0); }
  void m143(Date v, Integer p0, Integer p1) { v.addDays(p0, p1); }
  void m144(Date v) { v.addDays(); }
  void m145(Date v, Long p0) { v.addDays(p0); }
  void m146(Date v, Integer p0) { v.addMonths(p0); }
  void m147(Date v, Integer p0, Integer p1) { v.addMonths(p0, p1); }
  void m148(Date v) { v.addMonths(); }
  void m149(Date v, Long p0) { v.addMonths(p0); }
  void m150(Date v, Integer p0) { v.addYears(p0); }
  void m151(Date v, Integer p0, Integer p1) { v.addYears(p0, p1); }
  void m152(Date v) { v.addYears(); }
  void m153(Date v, Long p0) { v.addYears(p0); }
  void m154(Date v) { v.year(); }
  void m155(Date v, Integer p0) { v.year(p0); }
  void m156(Date v) { v.month(); }
  void m157(Date v, Integer p0) { v.month(p0); }
  void m158(Date v) { v.day(); }
  void m159(Date v, Integer p0) { v.day(p0); }
  void m160(Date v) { v.dayOfYear(); }
  void m161(Date v, Integer p0) { v.dayOfYear(p0); }
  void m162(Date v, Date p0) { v.daysBetween(p0); }
  void m163(Date v, Date p0, Integer p1) { v.daysBetween(p0, p1); }
  void m164(Date v) { v.daysBetween(); }
  void m165(Date v, Long p0) { v.daysBetween(p0); }
  void m166(Date v, Date p0) { v.monthsBetween(p0); }
  void m167(Date v, Date p0, Integer p1) { v.monthsBetween(p0, p1); }
  void m168(Date v) { v.monthsBetween(); }
  void m169(Date v, Long p0) { v.monthsBetween(p0); }
  void m170(Date v) { v.toStartOfMonth(); }
  void m171(Date v, Integer p0) { v.toStartOfMonth(p0); }
  void m172(Date v) { v.toStartOfWeek(); }
  void m173(Date v, Integer p0) { v.toStartOfWeek(p0); }
  void m174(Date v, Date p0) { v.isSameDay(p0); }
  void m175(Date v, Date p0, Integer p1) { v.isSameDay(p0, p1); }
  void m176(Date v) { v.isSameDay(); }
  void m177(Date v, Long p0) { v.isSameDay(p0); }
  void m178(Date v) { v.format(); }
  void m179(Date v, Integer p0) { v.format(p0); }
  void m180(Integer p0, Integer p1, Integer p2) { Datetime.newInstance(p0, p1, p2); }
  void m181(Integer p0, Integer p1, Integer p2, Integer p3) { Datetime.newInstance(p0, p1, p2, p3); }
  void m182(Integer p0, Integer p1) { Datetime.newInstance(p0, p1); }
  void m183(Long p0, Integer p1, Integer p2) { Datetime.newInstance(p0, p1, p2); }
  void m184(Double p0, Integer p1, Integer p2) { Datetime.newInstance(p0, p1, p2); }
  void m185(Integer p0, Integer p1, Integer p2, Integer p3, Integer p4, Integer p5) { Datetime.newInstance(p0, p1, p2, p3, p4, p5); }
  void m186(Integer p0, Integer p1, Integer p2, Integer p3, Integer p4, Integer p5, Integer p6) { Datetime.newInstance(p0, p1, p2, p3, p4, p5, p6); }
  void m187(Integer p0, Integer p1, Integer p2, Integer p3, Integer p4) { Datetime.newInstance(p0, p1, p2, p3, p4); }
  void m188(Long p0, Integer p1, Integer p2, Integer p3, Integer p4, Integer p5) { Datetime.newInstance(p0, p1, p2, p3, p4, p5); }
  void m189(Double p0, Integer p1, Integer p2, Integer p3, Integer p4, Integer p5) { Datetime.newInstance(p0, p1, p2, p3, p4, p5); }
  void m190(Date p0, Time p1) { Datetime.newInstance(p0, p1); }
  void m191(Long p0, Time p1) { Datetime.newInstance(p0, p1); }
  void m192(Long p0) { Datetime.newInstance(p0); }
  void m193() { Datetime.newInstance(); }
  void m194(Double p0) { Datetime.newInstance(p0); }
  void m195(Integer p0, Integer p1, Integer p2) { Datetime.newInstanceGmt(p0, p1, p2); }
  void m196(Integer p0, Integer p1, Integer p2, Integer p3) { Datetime.newInstanceGmt(p0, p1, p2, p3); }
  void m197(Integer p0, Integer p1) { Datetime.newInstanceGmt(p0, p1); }
  void m198(Long p0, Integer p1, Integer p2) { Datetime.newInstanceGmt(p0, p1, p2); }
  void m199(Double p0, Integer p1, Integer p2) { Datetime.newInstanceGmt(p0, p1, p2); }
}
// next class
public class Sb_Nb_Call_5C {
  void m0(Integer p0, Integer p1, Integer p2, Integer p3, Integer p4, Integer p5) { Datetime.newInstanceGmt(p0, p1, p2, p3, p4, p5); }
  void m1(Integer p0, Integer p1, Integer p2, Integer p3, Integer p4, Integer p5, Integer p6) { Datetime.newInstanceGmt(p0, p1, p2, p3, p4, p5, p6); }
  void m2(Integer p0, Integer p1, Integer p2, Integer p3, Integer p4) { Datetime.newInstanceGmt(p0, p1, p2, p3, p4); }
  void m3(Long p0, Integer p1, Integer p2, Integer p3, Integer p4, Integer p5) { Datetime.newInstanceGmt(p0, p1, p2, p3, p4, p5); }
  void m4(Double p0, Integer p1, Integer p2, Integer p3, Integer p4, Integer p5) { Datetime.newInstanceGmt(p0, p1, p2, p3, p4, p5); }
  void m5(Date p0, Time p1) { Datetime.newInstanceGmt(p0, p1); }
  void m6(Date p0) { Datetime.newInstanceGmt(p0); }
  void m7(Long p0, Time p1) { Datetime.newInstanceGmt(p0, p1); }
  void m8(String p0) { Datetime.valueOf(p0); }
  void m9(String p0, Integer p1) { Datetime.valueOf(p0, p1); }
  void m10() { Datetime.valueOf(); }
  void m11() { Datetime.valueOf(null); }
  void m12(Long p0, Integer p1) { Datetime.valueOf(p0, p1); }
  void m13(String p0) { Datetime.parse(p0); }
  void m14(String p0, Integer p1) { Datetime.parse(p0, p1); }
  void m15() { Datetime.parse(); }
  void m16(Long p0) { Datetime.parse(p0); }
  void m17(String p0) { Datetime.valueOfGmt(p0); }
  void m18(String p0, Integer p1) { Datetime.valueOfGmt(p0, p1); }
  void m19() { Datetime.valueOfGmt(); }
  void m20(Long p0) { Datetime.valueOfGmt(p0); }
  void m21() { Datetime.now(); }
  void m22(Integer p0) { Datetime.now(p0); }
  void m23(Datetime v, Object p0) { v.equals(p0); }
  void m24(Datetime v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m25(Datetime v) { v.equals(); }
  void m26(Datetime v) { v.hashCode(); }
  void m27(Datetime v, Integer p0) { v.hashCode(p0); }
  void m28(Datetime v) { v.toString(); }
  void m29(Datetime v, Integer p0) { v.toString(p0); }
  void m30(Datetime v) { v.getTime(); }
  void m31(Datetime v, Integer p0) { v.getTime(p0); }
  void m32(Datetime v) { v.hour(); }
  void m33(Datetime v, Integer p0) { v.hour(p0); }
  void m34(Datetime v) { v.hourGmt(); }
  void m35(Datetime v, Integer p0) { v.hourGmt(p0); }
  void m36(Datetime v) { v.minute(); }
  void m37(Datetime v, Integer p0) { v.minute(p0); }
  void m38(Datetime v) { v.minuteGmt(); }
  void m39(Datetime v, Integer p0) { v.minuteGmt(p0); }
  void m40(Datetime v) { v.second(); }
  void m41(Datetime v, Integer p0) { v.second(p0); }
  void m42(Datetime v) { v.secondGmt(); }
  void m43(Datetime v, Integer p0) { v.secondGmt(p0); }
  void m44(Datetime v) { v.millisecond(); }
  void m45(Datetime v, Integer p0) { v.millisecond(p0); }
  void m46(Datetime v) { v.millisecondGmt(); }
  void m47(Datetime v, Integer p0) { v.millisecondGmt(p0); }
  void m48(Datetime v) { v.day(); }
  void m49(Datetime v, Integer p0) { v.day(p0); }
  void m50(Datetime v) { v.dayGmt(); }
  void m51(Datetime v, Integer p0) { v.dayGmt(p0); }
  void m52(Datetime v) { v.month(); }
  void m53(Datetime v, Integer p0) { v.month(p0); }
  void m54(Datetime v) { v.monthGmt(); }
  void m55(Datetime v, Integer p0) { v.monthGmt(p0); }
  void m56(Datetime v) { v.year(); }
  void m57(Datetime v, Integer p0) { v.year(p0); }
  void m58(Datetime v) { v.yearGmt(); }
  void m59(Datetime v, Integer p0) { v.yearGmt(p0); }
  void m60(Datetime v) { v.dayOfYear(); }
  void m61(Datetime v, Integer p0) { v.dayOfYear(p0); }
  void m62(Datetime v) { v.dayOfYearGmt(); }
  void m63(Datetime v, Integer p0) { v.dayOfYearGmt(p0); }
  void m64(Datetime v) { v.date(); }
  void m65(Datetime v, Integer p0) { v.date(p0); }
  void m66(Datetime v) { v.dateGmt(); }
  void m67(Datetime v, Integer p0) { v.dateGmt(p0); }
  void m68(Datetime v) { v.time(); }
  void m69(Datetime v, Integer p0) { v.time(p0); }
  void m70(Datetime v) { v.timeGmt(); }
  void m71(Datetime v, Integer p0) { v.timeGmt(p0); }
  void m72(Datetime v, Integer p0) { v.addDays(p0); }
  void m73(Datetime v, Integer p0, Integer p1) { v.addDays(p0, p1); }
  void m74(Datetime v) { v.addDays(); }
  void m75(Datetime v, Long p0) { v.addDays(p0); }
  void m76(Datetime v, Time p0) { v.addDays(p0); }
  void m77(Datetime v, Integer p0) { v.addHours(p0); }
  void m78(Datetime v, Integer p0, Integer p1) { v.addHours(p0, p1); }
  void m79(Datetime v) { v.addHours(); }
  void m80(Datetime v, Long p0) { v.addHours(p0); }
  void m81(Datetime v, Integer p0) { v.addMinutes(p0); }
  void m82(Datetime v, Integer p0, Integer p1) { v.addMinutes(p0, p1); }
  void m83(Datetime v) { v.addMinutes(); }
  void m84(Datetime v, Long p0) { v.addMinutes(p0); }
  void m85(Datetime v, Integer p0) { v.addSeconds(p0); }
  void m86(Datetime v, Integer p0, Integer p1) { v.addSeconds(p0, p1); }
  void m87(Datetime v) { v.addSeconds(); }
  void m88(Datetime v, Long p0) { v.addSeconds(p0); }
  void m89(Datetime v, Integer p0) { v.addMonths(p0); }
  void m90(Datetime v, Integer p0, Integer p1) { v.addMonths(p0, p1); }
  void m91(Datetime v) { v.addMonths(); }
  void m92(Datetime v, Long p0) { v.addMonths(p0); }
  void m93(Datetime v, Integer p0) { v.addYears(p0); }
  void m94(Datetime v, Integer p0, Integer p1) { v.addYears(p0, p1); }
  void m95(Datetime v) { v.addYears(); }
  void m96(Datetime v, Long p0) { v.addYears(p0); }
  void m97(Datetime v, Datetime p0) { v.isSameDay(p0); }
  void m98(Datetime v, Datetime p0, Integer p1) { v.isSameDay(p0, p1); }
  void m99(Datetime v) { v.isSameDay(); }
  void m100(Datetime v, Long p0) { v.isSameDay(p0); }
  void m101(Datetime v) { v.format(); }
  void m102(Datetime v, Integer p0) { v.format(p0); }
  void m103(Datetime v, String p0, Integer p1) { v.format(p0, p1); }
  void m104(Datetime v, Long p0) { v.format(p0); }
  void m105(Datetime v, String p0, String p1) { v.format(p0, p1); }
  void m106(Datetime v, String p0, String p1, Integer p2) { v.format(p0, p1, p2); }
  void m107(Datetime v, Long p0, String p1) { v.format(p0, p1); }
  void m108(Datetime v, String p0) { v.formatGmt(p0); }
  void m109(Datetime v, String p0, Integer p1) { v.formatGmt(p0, p1); }
  void m110(Datetime v) { v.formatGmt(); }
  void m111(Datetime v, Long p0) { v.formatGmt(p0); }
  void m112(Datetime v) { v.formatLong(); }
  void m113(Datetime v, Integer p0) { v.formatLong(p0); }
  void m114(Integer p0, Integer p1, Integer p2, Integer p3) { Time.newInstance(p0, p1, p2, p3); }
  void m115(Integer p0, Integer p1, Integer p2, Integer p3, Integer p4) { Time.newInstance(p0, p1, p2, p3, p4); }
  void m116(Integer p0, Integer p1, Integer p2) { Time.newInstance(p0, p1, p2); }
  void m117(Long p0, Integer p1, Integer p2, Integer p3) { Time.newInstance(p0, p1, p2, p3); }
  void m118(Double p0, Integer p1, Integer p2, Integer p3) { Time.newInstance(p0, p1, p2, p3); }
  void m119(Time v, Object p0) { v.equals(p0); }
  void m120(Time v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m121(Time v) { v.equals(); }
  void m122(Time v) { v.hashCode(); }
  void m123(Time v, Integer p0) { v.hashCode(p0); }
  void m124(Time v) { v.toString(); }
  void m125(Time v, Integer p0) { v.toString(p0); }
  void m126(Time v) { v.hour(); }
  void m127(Time v, Integer p0) { v.hour(p0); }
  void m128(Time v) { v.minute(); }
  void m129(Time v, Integer p0) { v.minute(p0); }
  void m130(Time v) { v.second(); }
  void m131(Time v, Integer p0) { v.second(p0); }
  void m132(Time v) { v.millisecond(); }
  void m133(Time v, Integer p0) { v.millisecond(p0); }
  void m134(Time v, Integer p0) { v.addHours(p0); }
  void m135(Time v, Integer p0, Integer p1) { v.addHours(p0, p1); }
  void m136(Time v) { v.addHours(); }
  void m137(Time v, Long p0) { v.addHours(p0); }
  void m138(Time v, Integer p0) { v.addMinutes(p0); }
  void m139(Time v, Integer p0, Integer p1) { v.addMinutes(p0, p1); }
  void m140(Time v) { v.addMinutes(); }
  void m141(Time v, Long p0) { v.addMinutes(p0); }
  void m142(Time v, Integer p0) { v.addSeconds(p0); }
  void m143(Time v, Integer p0, Integer p1) { v.addSeconds(p0, p1); }
  void m144(Time v) { v.addSeconds(); }
  void m145(Time v, Long p0) { v.addSeconds(p0); }
  void m146(Time v, Integer p0) { v.addMilliseconds(p0); }
  void m147(Time v, Integer p0, Integer p1) { v.addMilliseconds(p0, p1); }
  void m148(Time v) { v.addMilliseconds(); }
  void m149(Time v, Long p0) { v.addMilliseconds(p0); }
  void m150(Date p0) { String.valueOf(p0); }
  void m151(Date p0, Integer p1) { String.valueOf(p0, p1); }
  void m152() { String.valueOf(); }
  void m153() { String.valueOf(null); }
  void m154(Datetime p0, Integer p1) { String.valueOf(p0, p1); }
  void m155() { System.now(); }
  void m156(Integer p0) { System.now(p0); }
  void m157() { System.currentTimeMillis(); }
  void m158(Integer p0) { System.currentTimeMillis(p0); }
  void m159() { System.today(); }
  void m160(Integer p0) { System.today(p0); }
  void m161(Schema.ChildRelationship v, Object p0) { v.equals(p0); }
  void m162(Schema.ChildRelationship v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m163(Schema.ChildRelationship v) { v.equals(); }
  void m164(Schema.ChildRelationship v) { v.hashCode(); }
  void m165(Schema.ChildRelationship v, Integer p0) { v.hashCode(p0); }
  void m166(Schema.ChildRelationship v) { v.getChildSObject(); }
  void m167(Schema.ChildRelationship v, Integer p0) { v.getChildSObject(p0); }
  void m168(Schema.ChildRelationship v) { v.getField(); }
  void m169(Schema.ChildRelationship v, Integer p0) { v.getField(p0); }
  void m170(Schema.ChildRelationship v) { v.getRelationshipName(); }
  void m171(Schema.ChildRelationship v, Integer p0) { v.getRelationshipName(p0); }
  void m172(Schema.ChildRelationship v) { v.isCascadeDelete(); }
  void m173(Schema.ChildRelationship v, Integer p0) { v.isCascadeDelete(p0); }
  void m174(Schema.ChildRelationship v) { v.isRestrictedDelete(); }
  void m175(Schema.ChildRelationship v, Integer p0) { v.isRestrictedDelete(p0); }
  void m176(Schema.ChildRelationship v) { v.isDeprecatedAndHidden(); }
  void m177(Schema.ChildRelationship v, Integer p0) { v.isDeprecatedAndHidden(p0); }
  void m178(Schema.ChildRelationship v) { v.getJunctionIdListNames(); }
  void m179(Schema.ChildRelationship v, Integer p0) { v.getJunctionIdListNames(p0); }
  void m180(Schema.ChildRelationship v) { v.getJunctionReferenceTo(); }
  void m181(Schema.ChildRelationship v, Integer p0) { v.getJunctionReferenceTo(p0); }
  void m182(List<String> p0) { System.Schema.describeSObjects(p0); }
  void m183(List<String> p0, Integer p1) { System.Schema.describeSObjects(p0, p1); }
  void m184() { System.Schema.describeSObjects(); }
  void m185(Long p0) { System.Schema.describeSObjects(p0); }
  void m186(List<String> p0, Schema.SObjectDescribeOptions p1, Integer p2) { System.Schema.describeSObjects(p0, p1, p2); }
  void m187(Long p0, Schema.SObjectDescribeOptions p1) { System.Schema.describeSObjects(p0, p1); }
  void m188(Double p0, Schema.SObjectDescribeOptions p1) { System.Schema.describeSObjects(p0, p1); }
  void m189() { System.Schema.getGlobalDescribe(); }
  void m190(Integer p0) { System.Schema.getGlobalDescribe(p0); }
  void m191(Schema.SObjectType v) { v.newSObject(); }
  void m192(Schema.SObjectType v, Integer p0) { v.newSObject(p0); }
  void m193(Schema.SObjectType v, Id p0, Integer p1) { v.newSObject(p0, p1); }
  void m194(Schema.SObjectType v, Long p0) { v.newSObject(p0); }
  void m195(Schema.SObjectType v, Id p0, Boolean p1) { v.newSObject(p0, p1); }
  void m196(Schema.SObjectType v, Id p0, Boolean p1, Integer p2) { v.newSObject(p0, p1, p2); }
  void m197(Schema.SObjectType v, Long p0, Boolean p1) { v.newSObject(p0, p1); }
  void m198(Schema.SObjectType v) { v.getDescribe(); }
  void m199(Schema.SObjectType v, Integer p0) { v.getDescribe(p0); }
}
// next class
public class Sb_Nb_Call_6C {
  void m0(Schema.SObjectType v, Schema.SObjectDescribeOptions p0, Integer p1) { v.getDescribe(p0, p1); }
  void m1(Schema.SObjectType v, Long p0) { v.getDescribe(p0); }
  void m2(Schema.SObjectType v, Object p0, Integer p1) { v.getDescribe(p0, p1); }
  void m3(Schema.SObjectField v) { v.toString(); }
  void m4(Schema.SObjectField v, Integer p0) { v.toString(p0); }
  void m5(Schema.SObjectField v, Object p0) { v.equals(p0); }
  void m6(Schema.SObjectField v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m7(Schema.SObjectField v) { v.equals(); }
  void m8(Schema.SObjectField v) { v.hashCode(); }
  void m9(Schema.SObjectField v, Integer p0) { v.hashCode(p0); }
  void m10(Schema.SObjectField v) { v.getDescribe(); }
  void m11(Schema.SObjectField v, Integer p0) { v.getDescribe(p0); }
  void m12(Schema.SObjectField v, Schema.FieldDescribeOptions p0, Integer p1) { v.getDescribe(p0, p1); }
  void m13(Schema.SObjectField v, Long p0) { v.getDescribe(p0); }
  void m14(Schema.SObjectField v, Object p0, Integer p1) { v.getDescribe(p0, p1); }
  void m15(Schema.DescribeSObjectResult v, Object p0) { v.equals(p0); }
  void m16(Schema.DescribeSObjectResult v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m17(Schema.DescribeSObjectResult v) { v.equals(); }
  void m18(Schema.DescribeSObjectResult v) { v.hashCode(); }
  void m19(Schema.DescribeSObjectResult v, Integer p0) { v.hashCode(p0); }
  void m20(Schema.DescribeSObjectResult v) { v.getKeyPrefix(); }
  void m21(Schema.DescribeSObjectResult v, Integer p0) { v.getKeyPrefix(p0); }
  void m22(Schema.DescribeSObjectResult v) { v.getName(); }
  void m23(Schema.DescribeSObjectResult v, Integer p0) { v.getName(p0); }
  void m24(Schema.DescribeSObjectResult v) { v.getLocalName(); }
  void m25(Schema.DescribeSObjectResult v, Integer p0) { v.getLocalName(p0); }
  void m26(Schema.DescribeSObjectResult v) { v.getLabel(); }
  void m27(Schema.DescribeSObjectResult v, Integer p0) { v.getLabel(p0); }
  void m28(Schema.DescribeSObjectResult v) { v.getLabelPlural(); }
  void m29(Schema.DescribeSObjectResult v, Integer p0) { v.getLabelPlural(p0); }
  void m30(Schema.DescribeSObjectResult v) { v.isCustom(); }
  void m31(Schema.DescribeSObjectResult v, Integer p0) { v.isCustom(p0); }
  void m32(Schema.DescribeSObjectResult v) { v.isCustomSetting(); }
  void m33(Schema.DescribeSObjectResult v, Integer p0) { v.isCustomSetting(p0); }
  void m34(Schema.DescribeSObjectResult v) { v.isFeedEnabled(); }
  void m35(Schema.DescribeSObjectResult v, Integer p0) { v.isFeedEnabled(p0); }
  void m36(Schema.DescribeSObjectResult v) { v.isDeprecatedAndHidden(); }
  void m37(Schema.DescribeSObjectResult v, Integer p0) { v.isDeprecatedAndHidden(p0); }
  void m38(Schema.DescribeSObjectResult v) { v.isAccessible(); }
  void m39(Schema.DescribeSObjectResult v, Integer p0) { v.isAccessible(p0); }
  void m40(Schema.DescribeSObjectResult v) { v.isQueryable(); }
  void m41(Schema.DescribeSObjectResult v, Integer p0) { v.isQueryable(p0); }
  void m42(Schema.DescribeSObjectResult v) { v.isCreateable(); }
  void m43(Schema.DescribeSObjectResult v, Integer p0) { v.isCreateable(p0); }
  void m44(Schema.DescribeSObjectResult v) { v.isUpdateable(); }
  void m45(Schema.DescribeSObjectResult v, Integer p0) { v.isUpdateable(p0); }
  void m46(Schema.DescribeSObjectResult v) { v.isDeletable(); }
  void m47(Schema.DescribeSObjectResult v, Integer p0) { v.isDeletable(p0); }
  void m48(Schema.DescribeSObjectResult v) { v.isSearchable(); }
  void m49(Schema.DescribeSObjectResult v, Integer p0) { v.isSearchable(p0); }
  void m50(Schema.DescribeSObjectResult v) { v.isMergeable(); }
  void m51(Schema.DescribeSObjectResult v, Integer p0) { v.isMergeable(p0); }
  void m52(Schema.DescribeSObjectResult v) { v.isUndeletable(); }
  void m53(Schema.DescribeSObjectResult v, Integer p0) { v.isUndeletable(p0); }
  void m54(Schema.DescribeSObjectResult v) { v.getSObjectType(); }
  void m55(Schema.DescribeSObjectResult v, Integer p0) { v.getSObjectType(p0); }
  void m56(Schema.DescribeSObjectResult v) { v.getChildRelationships(); }
  void m57(Schema.DescribeSObjectResult v, Integer p0) { v.getChildRelationships(p0); }
  void m58(Schema.DescribeSObjectResult v) { v.getRecordTypeInfosByDeveloperName(); }
  void m59(Schema.DescribeSObjectResult v, Integer p0) { v.getRecordTypeInfosByDeveloperName(p0); }
  void m60(Schema.DescribeSObjectResult v) { v.getRecordTypeInfosByName(); }
  void m61(Schema.DescribeSObjectResult v, Integer p0) { v.getRecordTypeInfosByName(p0); }
  void m62(Schema.DescribeSObjectResult v) { v.getRecordTypeInfos(); }
  void m63(Schema.DescribeSObjectResult v, Integer p0) { v.getRecordTypeInfos(p0); }
  void m64(Schema.DescribeSObjectResult v) { v.getRecordTypeInfosById(); }
  void m65(Schema.DescribeSObjectResult v, Integer p0) { v.getRecordTypeInfosById(p0); }
  void m66(Schema.RecordTypeInfo v) { v.getDeveloperName(); }
  void m67(Schema.RecordTypeInfo v, Integer p0) { v.getDeveloperName(p0); }
  void m68(Schema.RecordTypeInfo v) { v.getName(); }
  void m69(Schema.RecordTypeInfo v, Integer p0) { v.getName(p0); }
  void m70(Schema.RecordTypeInfo v) { v.getRecordTypeId(); }
  void m71(Schema.RecordTypeInfo v, Integer p0) { v.getRecordTypeId(p0); }
  void m72(Schema.RecordTypeInfo v) { v.isMaster(); }
  void m73(Schema.RecordTypeInfo v, Integer p0) { v.isMaster(p0); }
  void m74(Schema.RecordTypeInfo v) { v.isActive(); }
  void m75(Schema.RecordTypeInfo v, Integer p0) { v.isActive(p0); }
  void m76(Schema.RecordTypeInfo v) { v.isAvailable(); }
  void m77(Schema.RecordTypeInfo v, Integer p0) { v.isAvailable(p0); }
  void m78(Schema.RecordTypeInfo v) { v.isDefaultRecordTypeMapping(); }
  void m79(Schema.RecordTypeInfo v, Integer p0) { v.isDefaultRecordTypeMapping(p0); }
  void m80(Schema.FieldSet v) { v.getName(); }
  void m81(Schema.FieldSet v, Integer p0) { v.getName(p0); }
  void m82(Schema.FieldSet v) { v.getLabel(); }
  void m83(Schema.FieldSet v, Integer p0) { v.getLabel(p0); }
  void m84(Schema.FieldSet v) { v.getDescription(); }
  void m85(Schema.FieldSet v, Integer p0) { v.getDescription(p0); }
  void m86(Schema.FieldSet v) { v.getNameSpace(); }
  void m87(Schema.FieldSet v, Integer p0) { v.getNameSpace(p0); }
  void m88(Schema.FieldSet v) { v.getSObjectType(); }
  void m89(Schema.FieldSet v, Integer p0) { v.getSObjectType(p0); }
  void m90(Schema.FieldSet v) { v.getFields(); }
  void m91(Schema.FieldSet v, Integer p0) { v.getFields(p0); }
  void m92(Schema.FieldSetMember v, Object p0) { v.equals(p0); }
  void m93(Schema.FieldSetMember v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m94(Schema.FieldSetMember v) { v.equals(); }
  void m95(Schema.FieldSetMember v) { v.hashCode(); }
  void m96(Schema.FieldSetMember v, Integer p0) { v.hashCode(p0); }
  void m97(Schema.FieldSetMember v) { v.getFieldPath(); }
  void m98(Schema.FieldSetMember v, Integer p0) { v.getFieldPath(p0); }
  void m99(Schema.FieldSetMember v) { v.getLabel(); }
  void m100(Schema.FieldSetMember v, Integer p0) { v.getLabel(p0); }
  void m101(Schema.FieldSetMember v) { v.getRequired(); }
  void m102(Schema.FieldSetMember v, Integer p0) { v.getRequired(p0); }
  void m103(Schema.FieldSetMember v) { v.getDBRequired(); }
  void m104(Schema.FieldSetMember v, Integer p0) { v.getDBRequired(p0); }
  void m105(Schema.FieldSetMember v) { v.getType(); }
  void m106(Schema.FieldSetMember v, Integer p0) { v.getType(p0); }
  void m107(Schema.FieldSetMember v) { v.getSObjectField(); }
  void m108(Schema.FieldSetMember v, Integer p0) { v.getSObjectField(p0); }
  void m109(Schema.DescribeFieldResult v) { v.isPermissionable(); }
  void m110(Schema.DescribeFieldResult v, Integer p0) { v.isPermissionable(p0); }
  void m111(Schema.DescribeFieldResult v, Object p0) { v.equals(p0); }
  void m112(Schema.DescribeFieldResult v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m113(Schema.DescribeFieldResult v) { v.equals(); }
  void m114(Schema.DescribeFieldResult v) { v.hashCode(); }
  void m115(Schema.DescribeFieldResult v, Integer p0) { v.hashCode(p0); }
  void m116(Schema.DescribeFieldResult v) { v.getName(); }
  void m117(Schema.DescribeFieldResult v, Integer p0) { v.getName(p0); }
  void m118(Schema.DescribeFieldResult v) { v.getLocalName(); }
  void m119(Schema.DescribeFieldResult v, Integer p0) { v.getLocalName(p0); }
  void m120(Schema.DescribeFieldResult v) { v.getSoapType(); }
  void m121(Schema.DescribeFieldResult v, Integer p0) { v.getSoapType(p0); }
  void m122(Schema.DescribeFieldResult v) { v.isNameField(); }
  void m123(Schema.DescribeFieldResult v, Integer p0) { v.isNameField(p0); }
  void m124(Schema.DescribeFieldResult v) { v.getSObjectField(); }
  void m125(Schema.DescribeFieldResult v, Integer p0) { v.getSObjectField(p0); }
  void m126(Schema.DescribeFieldResult v) { v.getSObjectType(); }
  void m127(Schema.DescribeFieldResult v, Integer p0) { v.getSObjectType(p0); }
  void m128(Schema.DescribeFieldResult v) { v.isNamePointing(); }
  void m129(Schema.DescribeFieldResult v, Integer p0) { v.isNamePointing(p0); }
  void m130(Schema.DescribeFieldResult v) { v.getLength(); }
  void m131(Schema.DescribeFieldResult v, Integer p0) { v.getLength(p0); }
  void m132(Schema.DescribeFieldResult v) { v.getScale(); }
  void m133(Schema.DescribeFieldResult v, Integer p0) { v.getScale(p0); }
  void m134(Schema.DescribeFieldResult v) { v.getDigits(); }
  void m135(Schema.DescribeFieldResult v, Integer p0) { v.getDigits(p0); }
  void m136(Schema.DescribeFieldResult v) { v.getPrecision(); }
  void m137(Schema.DescribeFieldResult v, Integer p0) { v.getPrecision(p0); }
  void m138(Schema.DescribeFieldResult v) { v.getLabel(); }
  void m139(Schema.DescribeFieldResult v, Integer p0) { v.getLabel(p0); }
  void m140(Schema.DescribeFieldResult v) { v.getInlineHelpText(); }
  void m141(Schema.DescribeFieldResult v, Integer p0) { v.getInlineHelpText(p0); }
  void m142(Schema.DescribeFieldResult v) { v.getType(); }
  void m143(Schema.DescribeFieldResult v, Integer p0) { v.getType(p0); }
  void m144(Schema.DescribeFieldResult v) { v.getRelationshipOrder(); }
  void m145(Schema.DescribeFieldResult v, Integer p0) { v.getRelationshipOrder(p0); }
  void m146(Schema.DescribeFieldResult v) { v.isCascadeDelete(); }
  void m147(Schema.DescribeFieldResult v, Integer p0) { v.isCascadeDelete(p0); }
  void m148(Schema.DescribeFieldResult v) { v.getCompoundFieldName(); }
  void m149(Schema.DescribeFieldResult v, Integer p0) { v.getCompoundFieldName(p0); }
  void m150(Schema.DescribeFieldResult v) { v.getRelationshipName(); }
  void m151(Schema.DescribeFieldResult v, Integer p0) { v.getRelationshipName(p0); }
  void m152(Schema.DescribeFieldResult v) { v.getReferenceTo(); }
  void m153(Schema.DescribeFieldResult v, Integer p0) { v.getReferenceTo(p0); }
  void m154(Schema.DescribeFieldResult v) { v.getPicklistValues(); }
  void m155(Schema.DescribeFieldResult v, Integer p0) { v.getPicklistValues(p0); }
  void m156(Schema.DescribeFieldResult v) { v.getDefaultValue(); }
  void m157(Schema.DescribeFieldResult v, Integer p0) { v.getDefaultValue(p0); }
  void m158(Schema.DescribeFieldResult v) { v.getDefaultValueFormula(); }
  void m159(Schema.DescribeFieldResult v, Integer p0) { v.getDefaultValueFormula(p0); }
  void m160(Schema.DescribeFieldResult v) { v.isNillable(); }
  void m161(Schema.DescribeFieldResult v, Integer p0) { v.isNillable(p0); }
  void m162(Schema.DescribeFieldResult v) { v.isRestrictedPicklist(); }
  void m163(Schema.DescribeFieldResult v, Integer p0) { v.isRestrictedPicklist(p0); }
  void m164(Schema.DescribeFieldResult v) { v.isCreateable(); }
  void m165(Schema.DescribeFieldResult v, Integer p0) { v.isCreateable(p0); }
  void m166(Schema.DescribeFieldResult v) { v.isUpdateable(); }
  void m167(Schema.DescribeFieldResult v, Integer p0) { v.isUpdateable(p0); }
  void m168(Schema.DescribeFieldResult v) { v.isAccessible(); }
  void m169(Schema.DescribeFieldResult v, Integer p0) { v.isAccessible(p0); }
  void m170(Schema.DescribeFieldResult v) { v.isFilterable(); }
  void m171(Schema.DescribeFieldResult v, Integer p0) { v.isFilterable(p0); }
  void m172(Schema.DescribeFieldResult v) { v.isSortable(); }
  void m173(Schema.DescribeFieldResult v, Integer p0) { v.isSortable(p0); }
  void m174(Schema.DescribeFieldResult v) { v.isGroupable(); }
  void m175(Schema.DescribeFieldResult v, Integer p0) { v.isGroupable(p0); }
  void m176(Schema.DescribeFieldResult v) { v.isCustom(); }
  void m177(Schema.DescribeFieldResult v, Integer p0) { v.isCustom(p0); }
  void m178(Schema.DescribeFieldResult v) { v.isExternalId(); }
  void m179(Schema.DescribeFieldResult v, Integer p0) { v.isExternalId(p0); }
  void m180(Schema.DescribeFieldResult v) { v.isUnique(); }
  void m181(Schema.DescribeFieldResult v, Integer p0) { v.isUnique(p0); }
  void m182(Schema.DescribeFieldResult v) { v.isCaseSensitive(); }
  void m183(Schema.DescribeFieldResult v, Integer p0) { v.isCaseSensitive(p0); }
  void m184(Schema.DescribeFieldResult v) { v.isAutoNumber(); }
  void m185(Schema.DescribeFieldResult v, Integer p0) { v.isAutoNumber(p0); }
  void m186(Schema.DescribeFieldResult v) { v.isCalculated(); }
  void m187(Schema.DescribeFieldResult v, Integer p0) { v.isCalculated(p0); }
  void m188(Schema.DescribeFieldResult v) { v.isDefaultedOnCreate(); }
  void m189(Schema.DescribeFieldResult v, Integer p0) { v.isDefaultedOnCreate(p0); }
  void m190(Schema.DescribeFieldResult v) { v.isIdLookup(); }
  void m191(Schema.DescribeFieldResult v, Integer p0) { v.isIdLookup(p0); }
  void m192(Schema.DescribeFieldResult v) { v.isEncrypted(); }
  void m193(Schema.DescribeFieldResult v, Integer p0) { v.isEncrypted(p0); }
  void m194(Schema.DescribeFieldResult v) { v.isDeprecatedAndHidden(); }
  void m195(Schema.DescribeFieldResult v, Integer p0) { v.isDeprecatedAndHidden(p0); }
  void m196(Schema.PicklistEntry v, Object p0) { v.equals(p0); }
  void m197(Schema.PicklistEntry v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m198(Schema.PicklistEntry v) { v.equals(); }
  void m199(Schema.PicklistEntry v) { v.hashCode(); }
}
// next class
public class Sb_Nb_Call_7C {
  void m0(Schema.PicklistEntry v, Integer p0) { v.hashCode(p0); }
  void m1(Schema.PicklistEntry v) { v.getValue(); }
  void m2(Schema.PicklistEntry v, Integer p0) { v.getValue(p0); }
  void m3(Schema.PicklistEntry v) { v.getLabel(); }
  void m4(Schema.PicklistEntry v, Integer p0) { v.getLabel(p0); }
  void m5(Schema.PicklistEntry v) { v.isActive(); }
  void m6(Schema.PicklistEntry v, Integer p0) { v.isActive(p0); }
  void m7(Schema.PicklistEntry v) { v.isDefaultValue(); }
  void m8(Schema.PicklistEntry v, Integer p0) { v.isDefaultValue(p0); }
  void m9(dom.Document v, String p0) { v.load(p0); }
  void m10(dom.Document v, String p0, Integer p1) { v.load(p0, p1); }
  void m11(dom.Document v) { v.load(); }
  void m12(dom.Document v, Long p0) { v.load(p0); }
  void m13(dom.Document v) { v.getRootElement(); }
  void m14(dom.Document v, Integer p0) { v.getRootElement(p0); }
  void m15(dom.Document v, String p0, String p1, String p2) { v.createRootElement(p0, p1, p2); }
  void m16(dom.Document v, String p0, String p1, String p2, Integer p3) { v.createRootElement(p0, p1, p2, p3); }
  void m17(dom.Document v, String p0, String p1) { v.createRootElement(p0, p1); }
  void m18(dom.Document v, Long p0, String p1, String p2) { v.createRootElement(p0, p1, p2); }
  void m19(dom.Document v, Double p0, String p1, String p2) { v.createRootElement(p0, p1, p2); }
  void m20(dom.Document v) { v.toXmlString(); }
  void m21(dom.Document v, Integer p0) { v.toXmlString(p0); }
  void m22(Dom.XmlNode v) { v.getName(); }
  void m23(Dom.XmlNode v, Integer p0) { v.getName(p0); }
  void m24(Dom.XmlNode v) { v.getNamespace(); }
  void m25(Dom.XmlNode v, Integer p0) { v.getNamespace(p0); }
  void m26(Dom.XmlNode v) { v.getNodeType(); }
  void m27(Dom.XmlNode v, Integer p0) { v.getNodeType(p0); }
  void m28(Dom.XmlNode v) { v.getText(); }
  void m29(Dom.XmlNode v, Integer p0) { v.getText(p0); }
  void m30(Dom.XmlNode v) { v.getChildren(); }
  void m31(Dom.XmlNode v, Integer p0) { v.getChildren(p0); }
  void m32(Dom.XmlNode v) { v.getChildElements(); }
  void m33(Dom.XmlNode v, Integer p0) { v.getChildElements(p0); }
  void m34(Dom.XmlNode v, String p0, String p1) { v.getChildElement(p0, p1); }
  void m35(Dom.XmlNode v, String p0, String p1, Integer p2) { v.getChildElement(p0, p1, p2); }
  void m36(Dom.XmlNode v, String p0) { v.getChildElement(p0); }
  void m37(Dom.XmlNode v, Long p0, String p1) { v.getChildElement(p0, p1); }
  void m38(Dom.XmlNode v, Double p0, String p1) { v.getChildElement(p0, p1); }
  void m39(Dom.XmlNode v) { v.getParent(); }
  void m40(Dom.XmlNode v, Integer p0) { v.getParent(p0); }
  void m41(Dom.XmlNode v) { v.getAttributeCount(); }
  void m42(Dom.XmlNode v, Integer p0) { v.getAttributeCount(p0); }
  void m43(Dom.XmlNode v, Integer p0) { v.getAttributeKeyAt(p0); }
  void m44(Dom.XmlNode v, Integer p0, Integer p1) { v.getAttributeKeyAt(p0, p1); }
  void m45(Dom.XmlNode v) { v.getAttributeKeyAt(); }
  void m46(Dom.XmlNode v, Long p0) { v.getAttributeKeyAt(p0); }
  void m47(Dom.XmlNode v, String p0, String p1) { v.getAttributeValue(p0, p1); }
  void m48(Dom.XmlNode v, String p0, String p1, Integer p2) { v.getAttributeValue(p0, p1, p2); }
  void m49(Dom.XmlNode v, String p0) { v.getAttributeValue(p0); }
  void m50(Dom.XmlNode v, Long p0, String p1) { v.getAttributeValue(p0, p1); }
  void m51(Dom.XmlNode v, Double p0, String p1) { v.getAttributeValue(p0, p1); }
  void m52(Dom.XmlNode v, String p0, String p1) { v.getAttribute(p0, p1); }
  void m53(Dom.XmlNode v, String p0, String p1, Integer p2) { v.getAttribute(p0, p1, p2); }
  void m54(Dom.XmlNode v, String p0) { v.getAttribute(p0); }
  void m55(Dom.XmlNode v, Long p0, String p1) { v.getAttribute(p0, p1); }
  void m56(Dom.XmlNode v, Double p0, String p1) { v.getAttribute(p0, p1); }
  void m57(Dom.XmlNode v, String p0, String p1, String p2) { v.addChildElement(p0, p1, p2); }
  void m58(Dom.XmlNode v, String p0, String p1, String p2, Integer p3) { v.addChildElement(p0, p1, p2, p3); }
  void m59(Dom.XmlNode v, String p0, String p1) { v.addChildElement(p0, p1); }
  void m60(Dom.XmlNode v, Long p0, String p1, String p2) { v.addChildElement(p0, p1, p2); }
  void m61(Dom.XmlNode v, Double p0, String p1, String p2) { v.addChildElement(p0, p1, p2); }
  void m62(Dom.XmlNode v, String p0) { v.addTextNode(p0); }
  void m63(Dom.XmlNode v, String p0, Integer p1) { v.addTextNode(p0, p1); }
  void m64(Dom.XmlNode v) { v.addTextNode(); }
  void m65(Dom.XmlNode v, Long p0) { v.addTextNode(p0); }
  void m66(Dom.XmlNode v, String p0, String p1) { v.setAttribute(p0, p1); }
  void m67(Dom.XmlNode v, String p0, String p1, Integer p2) { v.setAttribute(p0, p1, p2); }
  void m68(Dom.XmlNode v, String p0) { v.setAttribute(p0); }
  void m69(Dom.XmlNode v, Long p0, String p1) { v.setAttribute(p0, p1); }
  void m70(Dom.XmlNode v, Double p0, String p1) { v.setAttribute(p0, p1); }
  void m71(System.Domain v) { v.getDomainType(); }
  void m72(System.Domain v, Integer p0) { v.getDomainType(p0); }
  void m73(System.Domain v) { v.getMyDomainName(); }
  void m74(System.Domain v, Integer p0) { v.getMyDomainName(p0); }
  void m75(System.Domain v) { v.getSandboxName(); }
  void m76(System.Domain v, Integer p0) { v.getSandboxName(p0); }
  void m77(System.Domain v, Object p0) { v.equals(p0); }
  void m78(System.Domain v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m79(System.Domain v) { v.equals(); }
  void m80(System.Domain v) { v.hashCode(); }
  void m81(System.Domain v, Integer p0) { v.hashCode(p0); }
  void m82() { System.DomainCreator.getOrgMyDomainHostname(); }
  void m83(Integer p0) { System.DomainCreator.getOrgMyDomainHostname(p0); }
  void m84() { System.DomainCreator.getLightningHostname(); }
  void m85(Integer p0) { System.DomainCreator.getLightningHostname(p0); }
  void m86(String p0) { System.DomainCreator.getVisualforceHostname(p0); }
  void m87(String p0, Integer p1) { System.DomainCreator.getVisualforceHostname(p0, p1); }
  void m88() { System.DomainCreator.getVisualforceHostname(); }
  void m89(Long p0) { System.DomainCreator.getVisualforceHostname(p0); }
  void m90(String p0) { System.DomainParser.parse(p0); }
  void m91(String p0, Integer p1) { System.DomainParser.parse(p0, p1); }
  void m92() { System.DomainParser.parse(); }
  void m93() { System.DomainParser.parse(null); }
  void m94(Long p0) { System.DomainParser.parse(p0); }
  void m95(Url p0, Integer p1) { System.DomainParser.parse(p0, p1); }
  void m96(Database.DuplicateError v) { v.getDuplicateResult(); }
  void m97(Database.DuplicateError v, Integer p0) { v.getDuplicateResult(p0); }
  void m98(Datacloud.DuplicateResult v) { v.getDuplicateRule(); }
  void m99(Datacloud.DuplicateResult v, Integer p0) { v.getDuplicateRule(p0); }
  void m100(Datacloud.DuplicateResult v) { v.getDuplicateRuleEntityType(); }
  void m101(Datacloud.DuplicateResult v, Integer p0) { v.getDuplicateRuleEntityType(p0); }
  void m102(Datacloud.DuplicateResult v) { v.isAllowSave(); }
  void m103(Datacloud.DuplicateResult v, Integer p0) { v.isAllowSave(p0); }
  void m104(Datacloud.DuplicateResult v) { v.getErrorMessage(); }
  void m105(Datacloud.DuplicateResult v, Integer p0) { v.getErrorMessage(p0); }
  void m106(Datacloud.DuplicateResult v) { v.getMatchResults(); }
  void m107(Datacloud.DuplicateResult v, Integer p0) { v.getMatchResults(p0); }
  void m108(Datacloud.MatchResult v) { v.getRule(); }
  void m109(Datacloud.MatchResult v, Integer p0) { v.getRule(p0); }
  void m110(Datacloud.MatchResult v) { v.getEntityType(); }
  void m111(Datacloud.MatchResult v, Integer p0) { v.getEntityType(p0); }
  void m112(Datacloud.MatchResult v) { v.isSuccess(); }
  void m113(Datacloud.MatchResult v, Integer p0) { v.isSuccess(p0); }
  void m114(Datacloud.MatchResult v) { v.getSize(); }
  void m115(Datacloud.MatchResult v, Integer p0) { v.getSize(p0); }
  void m116(Datacloud.MatchResult v) { v.getMatchRecords(); }
  void m117(Datacloud.MatchResult v, Integer p0) { v.getMatchRecords(p0); }
  void m118(Datacloud.MatchRecord v) { v.getRecord(); }
  void m119(Datacloud.MatchRecord v, Integer p0) { v.getRecord(p0); }
  void m120(Datacloud.MatchRecord v) { v.getMatchConfidence(); }
  void m121(Datacloud.MatchRecord v, Integer p0) { v.getMatchConfidence(p0); }
  void m122(Blob p0) { System.EncodingUtil.base64Encode(p0); }
  void m123(Blob p0, Integer p1) { System.EncodingUtil.base64Encode(p0, p1); }
  void m124() { System.EncodingUtil.base64Encode(); }
  void m125(Long p0) { System.EncodingUtil.base64Encode(p0); }
  void m126(String p0) { System.EncodingUtil.base64Decode(p0); }
  void m127(String p0, Integer p1) { System.EncodingUtil.base64Decode(p0, p1); }
  void m128() { System.EncodingUtil.base64Decode(); }
  void m129(Long p0) { System.EncodingUtil.base64Decode(p0); }
  void m130(Blob p0) { System.EncodingUtil.convertToHex(p0); }
  void m131(Blob p0, Integer p1) { System.EncodingUtil.convertToHex(p0, p1); }
  void m132() { System.EncodingUtil.convertToHex(); }
  void m133(Long p0) { System.EncodingUtil.convertToHex(p0); }
  void m134(String p0) { System.EncodingUtil.convertFromHex(p0); }
  void m135(String p0, Integer p1) { System.EncodingUtil.convertFromHex(p0, p1); }
  void m136() { System.EncodingUtil.convertFromHex(); }
  void m137(Long p0) { System.EncodingUtil.convertFromHex(p0); }
  void m138(String p0, String p1) { System.EncodingUtil.urlEncode(p0, p1); }
  void m139(String p0, String p1, Integer p2) { System.EncodingUtil.urlEncode(p0, p1, p2); }
  void m140(String p0) { System.EncodingUtil.urlEncode(p0); }
  void m141(Long p0, String p1) { System.EncodingUtil.urlEncode(p0, p1); }
  void m142(Double p0, String p1) { System.EncodingUtil.urlEncode(p0, p1); }
  void m143(String p0, String p1) { System.EncodingUtil.urlDecode(p0, p1); }
  void m144(String p0, String p1, Integer p2) { System.EncodingUtil.urlDecode(p0, p1, p2); }
  void m145(String p0) { System.EncodingUtil.urlDecode(p0); }
  void m146(Long p0, String p1) { System.EncodingUtil.urlDecode(p0, p1); }
  void m147(Double p0, String p1) { System.EncodingUtil.urlDecode(p0, p1); }
  void m148(SObject p0) { System.EventBus.publish(p0); }
  void m149(SObject p0, Integer p1) { System.EventBus.publish(p0, p1); }
  void m150() { System.EventBus.publish(); }
  void m151() { System.EventBus.publish(null); }
  void m152(Long p0) { System.EventBus.publish(p0); }
  void m153(List<Account> p0) { System.EventBus.publish(p0); }
  void m154(List<SObject> p0, Object p1, Integer p2) { System.EventBus.publish(p0, p1, p2); }
  void m155(Object p1) { System.EventBus.publish(null, p1); }
  void m156(Long p0, Object p1) { System.EventBus.publish(p0, p1); }
  void m157(Double p0, Object p1) { System.EventBus.publish(p0, p1); }
  void m158(List<Account> p0, Object p1) { System.EventBus.publish(p0, p1); }
  void m159(SObject p0, Object p1, Integer p2) { System.EventBus.publish(p0, p1, p2); }
  void m160(SObject p0, System.AccessLevel p1) { System.EventBus.publishWithAccessLevel(p0, p1); }
  void m161(SObject p0, System.AccessLevel p1, Integer p2) { System.EventBus.publishWithAccessLevel(p0, p1, p2); }
  void m162(SObject p0) { System.EventBus.publishWithAccessLevel(p0); }
  void m163(System.AccessLevel p1) { System.EventBus.publishWithAccessLevel(null, p1); }
  void m164(Long p0, System.AccessLevel p1) { System.EventBus.publishWithAccessLevel(p0, p1); }
  void m165(Double p0, System.AccessLevel p1) { System.EventBus.publishWithAccessLevel(p0, p1); }
  void m166(List<SObject> p0) { System.EventBus.publishWithAccessLevel(p0); }
  void m167(SObject p0, Object p1, System.AccessLevel p2, Integer p3) { System.EventBus.publishWithAccessLevel(p0, p1, p2, p3); }
  void m168(Object p1, System.AccessLevel p2) { System.EventBus.publishWithAccessLevel(null, p1, p2); }
  void m169(Long p0, Object p1, System.AccessLevel p2) { System.EventBus.publishWithAccessLevel(p0, p1, p2); }
  void m170(Double p0, Object p1, System.AccessLevel p2) { System.EventBus.publishWithAccessLevel(p0, p1, p2); }
  void m171(List<SObject> p0, Object p1, System.AccessLevel p2, Integer p3) { System.EventBus.publishWithAccessLevel(p0, p1, p2, p3); }
  void m172(EventBus.SuccessResult v) { v.getEventUuids(); }
  void m173(EventBus.SuccessResult v, Integer p0) { v.getEventUuids(p0); }
  void m174(EventBus.FailureResult v) { v.getEventUuids(); }
  void m175(EventBus.FailureResult v, Integer p0) { v.getEventUuids(p0); }
  void m176() { eventbus.TriggerContext.currentContext(); }
  void m177(Integer p0) { eventbus.TriggerContext.currentContext(p0); }
  void m178(eventbus.TriggerContext v, String p0) { v.setResumeCheckpoint(p0); }
  void m179(eventbus.TriggerContext v, String p0, Integer p1) { v.setResumeCheckpoint(p0, p1); }
  void m180(eventbus.TriggerContext v) { v.setResumeCheckpoint(); }
  void m181(eventbus.TriggerContext v, Long p0) { v.setResumeCheckpoint(p0); }
  void m182(eventbus.TriggerContext v) { v.getResumeCheckpoint(); }
  void m183(eventbus.TriggerContext v, Integer p0) { v.getResumeCheckpoint(p0); }
  void m184(EventBus.TestBroker v) { v.deliver(); }
  void m185(EventBus.TestBroker v, Integer p0) { v.deliver(p0); }
  void m186() { System.Test.getEventBus(); }
  void m187(Integer p0) { System.Test.getEventBus(p0); }
  void m188(System.Exception v, Object p0) { v.equals(p0); }
  void m189(System.Exception v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m190(System.Exception v) { v.equals(); }
  void m191(System.Exception v) { v.hashCode(); }
  void m192(System.Exception v, Integer p0) { v.hashCode(p0); }
  void m193(System.Exception v) { v.getMessage(); }
  void m194(System.Exception v, Integer p0) { v.getMessage(p0); }
  void m195(System.Exception v, String p0) { v.setMessage(p0); }
  void m196(System.Exception v, String p0, Integer p1) { v.setMessage(p0, p1); }
  void m197(System.Exception v) { v.setMessage(); }
  void m198(System.Exception v, Long p0) { v.setMessage(p0); }
  void m199(System.Exception v) { v.getTypeName(); }
}
// next class
public class Sb_Nb_Call_8C {
  void m0(System.Exception v, Integer p0) { v.getTypeName(p0); }
  void m1(System.Exception v) { v.getLineNumber(); }
  void m2(System.Exception v, Integer p0) { v.getLineNumber(p0); }
  void m3(System.Exception v) { v.getCause(); }
  void m4(System.Exception v, Integer p0) { v.getCause(p0); }
  void m5(System.Exception v, Exception p0) { v.initCause(p0); }
  void m6(System.Exception v, Exception p0, Integer p1) { v.initCause(p0, p1); }
  void m7(System.Exception v) { v.initCause(); }
  void m8(System.Exception v, Long p0) { v.initCause(p0); }
  void m9(System.Exception v) { v.getStackTraceString(); }
  void m10(System.Exception v, Integer p0) { v.getStackTraceString(p0); }
  void m11(System.Exception v) { v.toString(); }
  void m12(System.Exception v, Integer p0) { v.toString(p0); }
  void m13(System.QueryException v) { v.getInaccessibleFields(); }
  void m14(System.QueryException v, Integer p0) { v.getInaccessibleFields(p0); }
  void m15(System.AuraHandledException v, String p0) { v.setMessage(p0); }
  void m16(System.AuraHandledException v, String p0, Integer p1) { v.setMessage(p0, p1); }
  void m17(System.AuraHandledException v) { v.setMessage(); }
  void m18(System.AuraHandledException v, Long p0) { v.setMessage(p0); }
  void m19(System.DmlException v) { v.getNumDml(); }
  void m20(System.DmlException v, Integer p0) { v.getNumDml(p0); }
  void m21(System.DmlException v, Integer p0) { v.getDmlIndex(p0); }
  void m22(System.DmlException v, Integer p0, Integer p1) { v.getDmlIndex(p0, p1); }
  void m23(System.DmlException v) { v.getDmlIndex(); }
  void m24(System.DmlException v, Long p0) { v.getDmlIndex(p0); }
  void m25(System.DmlException v, Integer p0) { v.getDmlId(p0); }
  void m26(System.DmlException v, Integer p0, Integer p1) { v.getDmlId(p0, p1); }
  void m27(System.DmlException v) { v.getDmlId(); }
  void m28(System.DmlException v, Long p0) { v.getDmlId(p0); }
  void m29(System.DmlException v, Integer p0) { v.getDmlMessage(p0); }
  void m30(System.DmlException v, Integer p0, Integer p1) { v.getDmlMessage(p0, p1); }
  void m31(System.DmlException v) { v.getDmlMessage(); }
  void m32(System.DmlException v, Long p0) { v.getDmlMessage(p0); }
  void m33(System.DmlException v, Integer p0) { v.getDmlStatusCode(p0); }
  void m34(System.DmlException v, Integer p0, Integer p1) { v.getDmlStatusCode(p0, p1); }
  void m35(System.DmlException v) { v.getDmlStatusCode(); }
  void m36(System.DmlException v, Long p0) { v.getDmlStatusCode(p0); }
  void m37(System.DmlException v, Integer p0) { v.getDmlType(p0); }
  void m38(System.DmlException v, Integer p0, Integer p1) { v.getDmlType(p0, p1); }
  void m39(System.DmlException v) { v.getDmlType(); }
  void m40(System.DmlException v, Long p0) { v.getDmlType(p0); }
  void m41(System.DmlException v, Integer p0) { v.getDmlFieldNames(p0); }
  void m42(System.DmlException v, Integer p0, Integer p1) { v.getDmlFieldNames(p0, p1); }
  void m43(System.DmlException v) { v.getDmlFieldNames(); }
  void m44(System.DmlException v, Long p0) { v.getDmlFieldNames(p0); }
  void m45(String p0, Boolean p1) { System.FeatureManagement.setPackageBooleanValue(p0, p1); }
  void m46(String p0, Boolean p1, Integer p2) { System.FeatureManagement.setPackageBooleanValue(p0, p1, p2); }
  void m47(String p0) { System.FeatureManagement.setPackageBooleanValue(p0); }
  void m48(Long p0, Boolean p1) { System.FeatureManagement.setPackageBooleanValue(p0, p1); }
  void m49(Double p0, Boolean p1) { System.FeatureManagement.setPackageBooleanValue(p0, p1); }
  void m50(String p0) { System.FeatureManagement.checkPackageBooleanValue(p0); }
  void m51(String p0, Integer p1) { System.FeatureManagement.checkPackageBooleanValue(p0, p1); }
  void m52() { System.FeatureManagement.checkPackageBooleanValue(); }
  void m53(Long p0) { System.FeatureManagement.checkPackageBooleanValue(p0); }
  void m54(String p0, Integer p1) { System.FeatureManagement.setPackageIntegerValue(p0, p1); }
  void m55(String p0, Integer p1, Integer p2) { System.FeatureManagement.setPackageIntegerValue(p0, p1, p2); }
  void m56(String p0) { System.FeatureManagement.setPackageIntegerValue(p0); }
  void m57(Long p0, Integer p1) { System.FeatureManagement.setPackageIntegerValue(p0, p1); }
  void m58(Double p0, Integer p1) { System.FeatureManagement.setPackageIntegerValue(p0, p1); }
  void m59(String p0) { System.FeatureManagement.checkPackageIntegerValue(p0); }
  void m60(String p0, Integer p1) { System.FeatureManagement.checkPackageIntegerValue(p0, p1); }
  void m61() { System.FeatureManagement.checkPackageIntegerValue(); }
  void m62(Long p0) { System.FeatureManagement.checkPackageIntegerValue(p0); }
  void m63(String p0, Date p1) { System.FeatureManagement.setPackageDateValue(p0, p1); }
  void m64(String p0, Date p1, Integer p2) { System.FeatureManagement.setPackageDateValue(p0, p1, p2); }
  void m65(String p0) { System.FeatureManagement.setPackageDateValue(p0); }
  void m66(Long p0, Date p1) { System.FeatureManagement.setPackageDateValue(p0, p1); }
  void m67(Double p0, Date p1) { System.FeatureManagement.setPackageDateValue(p0, p1); }
  void m68(String p0) { System.FeatureManagement.checkPackageDateValue(p0); }
  void m69(String p0, Integer p1) { System.FeatureManagement.checkPackageDateValue(p0, p1); }
  void m70() { System.FeatureManagement.checkPackageDateValue(); }
  void m71(Long p0) { System.FeatureManagement.checkPackageDateValue(p0); }
  void m72(String p0) { System.FeatureManagement.checkPermission(p0); }
  void m73(String p0, Integer p1) { System.FeatureManagement.checkPermission(p0, p1); }
  void m74() { System.FeatureManagement.checkPermission(); }
  void m75(Long p0) { System.FeatureManagement.checkPermission(p0); }
  void m76(Messaging.EmailFileAttachment v, Blob p0) { v.setBody(p0); }
  void m77(Messaging.EmailFileAttachment v, Blob p0, Integer p1) { v.setBody(p0, p1); }
  void m78(Messaging.EmailFileAttachment v) { v.setBody(); }
  void m79(Messaging.EmailFileAttachment v, Long p0) { v.setBody(p0); }
  void m80(Messaging.EmailFileAttachment v) { v.getBody(); }
  void m81(Messaging.EmailFileAttachment v, Integer p0) { v.getBody(p0); }
  void m82(Messaging.EmailFileAttachment v, String p0) { v.setFileName(p0); }
  void m83(Messaging.EmailFileAttachment v, String p0, Integer p1) { v.setFileName(p0, p1); }
  void m84(Messaging.EmailFileAttachment v) { v.setFileName(); }
  void m85(Messaging.EmailFileAttachment v, Long p0) { v.setFileName(p0); }
  void m86(Messaging.EmailFileAttachment v) { v.getFileName(); }
  void m87(Messaging.EmailFileAttachment v, Integer p0) { v.getFileName(p0); }
  void m88(Messaging.EmailFileAttachment v, String p0) { v.setContentType(p0); }
  void m89(Messaging.EmailFileAttachment v, String p0, Integer p1) { v.setContentType(p0, p1); }
  void m90(Messaging.EmailFileAttachment v) { v.setContentType(); }
  void m91(Messaging.EmailFileAttachment v, Long p0) { v.setContentType(p0); }
  void m92(Messaging.EmailFileAttachment v) { v.getContentType(); }
  void m93(Messaging.EmailFileAttachment v, Integer p0) { v.getContentType(p0); }
  void m94(Messaging.EmailFileAttachment v, Boolean p0) { v.setInline(p0); }
  void m95(Messaging.EmailFileAttachment v, Boolean p0, Integer p1) { v.setInline(p0, p1); }
  void m96(Messaging.EmailFileAttachment v) { v.setInline(); }
  void m97(Messaging.EmailFileAttachment v, Long p0) { v.setInline(p0); }
  void m98(Messaging.EmailFileAttachment v) { v.getInline(); }
  void m99(Messaging.EmailFileAttachment v, Integer p0) { v.getInline(p0); }
  void m100(Messaging.EmailFileAttachment v) { v.getId(); }
  void m101(Messaging.EmailFileAttachment v, Integer p0) { v.getId(p0); }
  void m102(Messaging.EmailFileAttachment v, Object p0) { v.equals(p0); }
  void m103(Messaging.EmailFileAttachment v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m104(Messaging.EmailFileAttachment v) { v.equals(); }
  void m105(Messaging.EmailFileAttachment v) { v.toString(); }
  void m106(Messaging.EmailFileAttachment v, Integer p0) { v.toString(p0); }
  void m107(List<SObject> p0) { Datacloud.FindDuplicates.findDuplicates(p0); }
  void m108(List<SObject> p0, Integer p1) { Datacloud.FindDuplicates.findDuplicates(p0, p1); }
  void m109() { Datacloud.FindDuplicates.findDuplicates(); }
  void m110(Long p0) { Datacloud.FindDuplicates.findDuplicates(p0); }
  void m111(List<Id> p0) { Datacloud.FindDuplicatesByIds.findDuplicatesByIds(p0); }
  void m112(List<Id> p0, Integer p1) { Datacloud.FindDuplicatesByIds.findDuplicatesByIds(p0, p1); }
  void m113() { Datacloud.FindDuplicatesByIds.findDuplicatesByIds(); }
  void m114(Long p0) { Datacloud.FindDuplicatesByIds.findDuplicatesByIds(p0); }
  void m115(Datacloud.FindDuplicatesResult v) { v.isSuccess(); }
  void m116(Datacloud.FindDuplicatesResult v, Integer p0) { v.isSuccess(p0); }
  void m117(Datacloud.FindDuplicatesResult v) { v.getErrors(); }
  void m118(Datacloud.FindDuplicatesResult v, Integer p0) { v.getErrors(p0); }
  void m119(Datacloud.FindDuplicatesResult v) { v.getDuplicateResults(); }
  void m120(Datacloud.FindDuplicatesResult v, Integer p0) { v.getDuplicateResults(p0); }
  void m121(String p0, Map<String,Object> p1) { Flow.Interview.createInterview(p0, p1); }
  void m122(String p0, Map<String,Object> p1, Integer p2) { Flow.Interview.createInterview(p0, p1, p2); }
  void m123(String p0) { Flow.Interview.createInterview(p0); }
  void m124(Long p0, Map<String,Object> p1) { Flow.Interview.createInterview(p0, p1); }
  void m125(Double p0, Map<String,Object> p1) { Flow.Interview.createInterview(p0, p1); }
  void m126(String p0, String p1, Map<String,Object> p2) { Flow.Interview.createInterview(p0, p1, p2); }
  void m127(String p0, String p1, Map<String,Object> p2, Integer p3) { Flow.Interview.createInterview(p0, p1, p2, p3); }
  void m128(Long p0, String p1, Map<String,Object> p2) { Flow.Interview.createInterview(p0, p1, p2); }
  void m129(Flow.Interview v) { v.start(); }
  void m130(Flow.Interview v, Integer p0) { v.start(p0); }
  void m131(Flow.Interview v, String p0) { v.getVariableValue(p0); }
  void m132(Flow.Interview v, String p0, Integer p1) { v.getVariableValue(p0, p1); }
  void m133(Flow.Interview v) { v.getVariableValue(); }
  void m134(Flow.Interview v, Long p0) { v.getVariableValue(p0); }
  void m135() { System.Formula.builder(); }
  void m136(Integer p0) { System.Formula.builder(p0); }
  void m137(FormulaEval.FormulaBuilder v, System.Type p0) { v.withType(p0); }
  void m138(FormulaEval.FormulaBuilder v, System.Type p0, Integer p1) { v.withType(p0, p1); }
  void m139(FormulaEval.FormulaBuilder v) { v.withType(); }
  void m140(FormulaEval.FormulaBuilder v) { v.withType(null); }
  void m141(FormulaEval.FormulaBuilder v, Long p0) { v.withType(p0); }
  void m142(FormulaEval.FormulaBuilder v, Schema.SObjectType p0, Integer p1) { v.withType(p0, p1); }
  void m143(FormulaEval.FormulaBuilder v, FormulaEval.FormulaReturnType p0) { v.withReturnType(p0); }
  void m144(FormulaEval.FormulaBuilder v, FormulaEval.FormulaReturnType p0, Integer p1) { v.withReturnType(p0, p1); }
  void m145(FormulaEval.FormulaBuilder v) { v.withReturnType(); }
  void m146(FormulaEval.FormulaBuilder v, Long p0) { v.withReturnType(p0); }
  void m147(FormulaEval.FormulaBuilder v, formulaeval.FormulaReturnType p0, Integer p1) { v.withReturnType(p0, p1); }
  void m148(FormulaEval.FormulaBuilder v, String p0) { v.withFormula(p0); }
  void m149(FormulaEval.FormulaBuilder v, String p0, Integer p1) { v.withFormula(p0, p1); }
  void m150(FormulaEval.FormulaBuilder v) { v.withFormula(); }
  void m151(FormulaEval.FormulaBuilder v, Long p0) { v.withFormula(p0); }
  void m152(FormulaEval.FormulaBuilder v, Boolean p0) { v.parseAsTemplate(p0); }
  void m153(FormulaEval.FormulaBuilder v, Boolean p0, Integer p1) { v.parseAsTemplate(p0, p1); }
  void m154(FormulaEval.FormulaBuilder v) { v.parseAsTemplate(); }
  void m155(FormulaEval.FormulaBuilder v, Long p0) { v.parseAsTemplate(p0); }
  void m156(FormulaEval.FormulaBuilder v, Boolean p0) { v.treatNumericNullAsZero(p0); }
  void m157(FormulaEval.FormulaBuilder v, Boolean p0, Integer p1) { v.treatNumericNullAsZero(p0, p1); }
  void m158(FormulaEval.FormulaBuilder v) { v.treatNumericNullAsZero(); }
  void m159(FormulaEval.FormulaBuilder v, Long p0) { v.treatNumericNullAsZero(p0); }
  void m160(FormulaEval.FormulaBuilder v, List<FormulaEval.FormulaGlobal> p0) { v.withGlobalVariables(p0); }
  void m161(FormulaEval.FormulaBuilder v, List<FormulaEval.FormulaGlobal> p0, Integer p1) { v.withGlobalVariables(p0, p1); }
  void m162(FormulaEval.FormulaBuilder v) { v.withGlobalVariables(); }
  void m163(FormulaEval.FormulaBuilder v, Long p0) { v.withGlobalVariables(p0); }
  void m164(FormulaEval.FormulaBuilder v, List<formulaeval.FormulaGlobal> p0, Integer p1) { v.withGlobalVariables(p0, p1); }
  void m165(FormulaEval.FormulaBuilder v) { v.build(); }
  void m166(FormulaEval.FormulaBuilder v, Integer p0) { v.build(p0); }
  void m167(FormulaEval.FormulaInstance v, Object p0) { v.evaluate(p0); }
  void m168(FormulaEval.FormulaInstance v, Object p0, Integer p1) { v.evaluate(p0, p1); }
  void m169(FormulaEval.FormulaInstance v) { v.evaluate(); }
  void m170(FormulaEval.FormulaInstance v) { v.getReferencedFields(); }
  void m171(FormulaEval.FormulaInstance v, Integer p0) { v.getReferencedFields(p0); }
  void m172(List<SObject> p0) { System.Formula.recalculateFormulas(p0); }
  void m173(List<SObject> p0, Integer p1) { System.Formula.recalculateFormulas(p0, p1); }
  void m174() { System.Formula.recalculateFormulas(); }
  void m175(Long p0) { System.Formula.recalculateFormulas(p0); }
  void m176(System.FormulaRecalcResult v) { v.isSuccess(); }
  void m177(System.FormulaRecalcResult v, Integer p0) { v.isSuccess(p0); }
  void m178(System.FormulaRecalcResult v) { v.getErrors(); }
  void m179(System.FormulaRecalcResult v, Integer p0) { v.getErrors(p0); }
  void m180(System.HttpRequest v, Object p0) { v.equals(p0); }
  void m181(System.HttpRequest v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m182(System.HttpRequest v) { v.equals(); }
  void m183(System.HttpRequest v) { v.hashCode(); }
  void m184(System.HttpRequest v, Integer p0) { v.hashCode(p0); }
  void m185(System.HttpRequest v, String p0) { v.setEndpoint(p0); }
  void m186(System.HttpRequest v, String p0, Integer p1) { v.setEndpoint(p0, p1); }
  void m187(System.HttpRequest v) { v.setEndpoint(); }
  void m188(System.HttpRequest v, Long p0) { v.setEndpoint(p0); }
  void m189(System.HttpRequest v) { v.getEndpoint(); }
  void m190(System.HttpRequest v, Integer p0) { v.getEndpoint(p0); }
  void m191(System.HttpRequest v, String p0) { v.setMethod(p0); }
  void m192(System.HttpRequest v, String p0, Integer p1) { v.setMethod(p0, p1); }
  void m193(System.HttpRequest v) { v.setMethod(); }
  void m194(System.HttpRequest v, Long p0) { v.setMethod(p0); }
  void m195(System.HttpRequest v) { v.getMethod(); }
  void m196(System.HttpRequest v, Integer p0) { v.getMethod(p0); }
  void m197(System.HttpRequest v, String p0) { v.setBody(p0); }
  void m198(System.HttpRequest v, String p0, Integer p1) { v.setBody(p0, p1); }
  void m199(System.HttpRequest v) { v.setBody(); }
}
// next class
public class Sb_Nb_Call_9C {
  void m0(System.HttpRequest v, Long p0) { v.setBody(p0); }
  void m1(System.HttpRequest v) { v.getBody(); }
  void m2(System.HttpRequest v, Integer p0) { v.getBody(p0); }
  void m3(System.HttpRequest v, Blob p0) { v.setBodyAsBlob(p0); }
  void m4(System.HttpRequest v, Blob p0, Integer p1) { v.setBodyAsBlob(p0, p1); }
  void m5(System.HttpRequest v) { v.setBodyAsBlob(); }
  void m6(System.HttpRequest v, Long p0) { v.setBodyAsBlob(p0); }
  void m7(System.HttpRequest v) { v.getBodyAsBlob(); }
  void m8(System.HttpRequest v, Integer p0) { v.getBodyAsBlob(p0); }
  void m9(System.HttpRequest v, String p0, String p1) { v.setHeader(p0, p1); }
  void m10(System.HttpRequest v, String p0, String p1, Integer p2) { v.setHeader(p0, p1, p2); }
  void m11(System.HttpRequest v, String p0) { v.setHeader(p0); }
  void m12(System.HttpRequest v, Long p0, String p1) { v.setHeader(p0, p1); }
  void m13(System.HttpRequest v, Double p0, String p1) { v.setHeader(p0, p1); }
  void m14(System.HttpRequest v, String p0) { v.getHeader(p0); }
  void m15(System.HttpRequest v, String p0, Integer p1) { v.getHeader(p0, p1); }
  void m16(System.HttpRequest v) { v.getHeader(); }
  void m17(System.HttpRequest v, Long p0) { v.getHeader(p0); }
  void m18(System.HttpRequest v, Boolean p0) { v.setCompressed(p0); }
  void m19(System.HttpRequest v, Boolean p0, Integer p1) { v.setCompressed(p0, p1); }
  void m20(System.HttpRequest v) { v.setCompressed(); }
  void m21(System.HttpRequest v, Long p0) { v.setCompressed(p0); }
  void m22(System.HttpRequest v) { v.getCompressed(); }
  void m23(System.HttpRequest v, Integer p0) { v.getCompressed(p0); }
  void m24(System.HttpRequest v, Integer p0) { v.setTimeout(p0); }
  void m25(System.HttpRequest v, Integer p0, Integer p1) { v.setTimeout(p0, p1); }
  void m26(System.HttpRequest v) { v.setTimeout(); }
  void m27(System.HttpRequest v, Long p0) { v.setTimeout(p0); }
  void m28(System.HttpRequest v) { v.toString(); }
  void m29(System.HttpRequest v, Integer p0) { v.toString(p0); }
  void m30(System.HttpResponse v, Integer p0) { v.setStatusCode(p0); }
  void m31(System.HttpResponse v, Integer p0, Integer p1) { v.setStatusCode(p0, p1); }
  void m32(System.HttpResponse v) { v.setStatusCode(); }
  void m33(System.HttpResponse v, Long p0) { v.setStatusCode(p0); }
  void m34(System.HttpResponse v) { v.getStatusCode(); }
  void m35(System.HttpResponse v, Integer p0) { v.getStatusCode(p0); }
  void m36(System.HttpResponse v, String p0) { v.setStatus(p0); }
  void m37(System.HttpResponse v, String p0, Integer p1) { v.setStatus(p0, p1); }
  void m38(System.HttpResponse v) { v.setStatus(); }
  void m39(System.HttpResponse v, Long p0) { v.setStatus(p0); }
  void m40(System.HttpResponse v) { v.getStatus(); }
  void m41(System.HttpResponse v, Integer p0) { v.getStatus(p0); }
  void m42(System.HttpResponse v, String p0) { v.setBody(p0); }
  void m43(System.HttpResponse v, String p0, Integer p1) { v.setBody(p0, p1); }
  void m44(System.HttpResponse v) { v.setBody(); }
  void m45(System.HttpResponse v, Long p0) { v.setBody(p0); }
  void m46(System.HttpResponse v) { v.getBody(); }
  void m47(System.HttpResponse v, Integer p0) { v.getBody(p0); }
  void m48(System.HttpResponse v, Blob p0) { v.setBodyAsBlob(p0); }
  void m49(System.HttpResponse v, Blob p0, Integer p1) { v.setBodyAsBlob(p0, p1); }
  void m50(System.HttpResponse v) { v.setBodyAsBlob(); }
  void m51(System.HttpResponse v, Long p0) { v.setBodyAsBlob(p0); }
  void m52(System.HttpResponse v) { v.getBodyAsBlob(); }
  void m53(System.HttpResponse v, Integer p0) { v.getBodyAsBlob(p0); }
  void m54(System.HttpResponse v, String p0, String p1) { v.setHeader(p0, p1); }
  void m55(System.HttpResponse v, String p0, String p1, Integer p2) { v.setHeader(p0, p1, p2); }
  void m56(System.HttpResponse v, String p0) { v.setHeader(p0); }
  void m57(System.HttpResponse v, Long p0, String p1) { v.setHeader(p0, p1); }
  void m58(System.HttpResponse v, Double p0, String p1) { v.setHeader(p0, p1); }
  void m59(System.HttpResponse v, String p0) { v.getHeader(p0); }
  void m60(System.HttpResponse v, String p0, Integer p1) { v.getHeader(p0, p1); }
  void m61(System.HttpResponse v) { v.getHeader(); }
  void m62(System.HttpResponse v, Long p0) { v.getHeader(p0); }
  void m63(System.HttpResponse v) { v.getHeaderKeys(); }
  void m64(System.HttpResponse v, Integer p0) { v.getHeaderKeys(p0); }
  void m65(System.HttpResponse v) { v.toString(); }
  void m66(System.HttpResponse v, Integer p0) { v.toString(p0); }
  void m67(System.Http v, HttpRequest p0) { v.send(p0); }
  void m68(System.Http v, HttpRequest p0, Integer p1) { v.send(p0, p1); }
  void m69(System.Http v) { v.send(); }
  void m70(System.Http v, Long p0) { v.send(p0); }
  void m71(System.Http v, Object p0, Integer p1) { v.send(p0, p1); }
  void m72(Type p0, Object p1) { System.Test.setMock(p0, p1); }
  void m73(Type p0, Object p1, Integer p2) { System.Test.setMock(p0, p1, p2); }
  void m74(Type p0) { System.Test.setMock(p0); }
  void m75(Long p0, Object p1) { System.Test.setMock(p0, p1); }
  void m76(Double p0, Object p1) { System.Test.setMock(p0, p1); }
  void m77(System.Type p0, Object p1, Integer p2) { System.Test.setMock(p0, p1, p2); }
  void m78(System.Type p0) { System.Test.setMock(p0); }
  void m79() { System.Limits.getCallouts(); }
  void m80(Integer p0) { System.Limits.getCallouts(p0); }
  void m81() { System.Limits.getLimitCallouts(); }
  void m82(Integer p0) { System.Limits.getLimitCallouts(p0); }
  void m83(String p0) { Id.valueOf(p0); }
  void m84(String p0, Integer p1) { Id.valueOf(p0, p1); }
  void m85() { Id.valueOf(); }
  void m86(Long p0) { Id.valueOf(p0); }
  void m87(String p0, Boolean p1) { Id.valueOf(p0, p1); }
  void m88(String p0, Boolean p1, Integer p2) { Id.valueOf(p0, p1, p2); }
  void m89(Long p0, Boolean p1) { Id.valueOf(p0, p1); }
  void m90(System.InstallContext v) { v.isUpgrade(); }
  void m91(System.InstallContext v, Integer p0) { v.isUpgrade(p0); }
  void m92(System.InstallContext v) { v.isPush(); }
  void m93(System.InstallContext v, Integer p0) { v.isPush(p0); }
  void m94(System.InstallContext v) { v.previousVersion(); }
  void m95(System.InstallContext v, Integer p0) { v.previousVersion(p0); }
  void m96(System.InstallContext v) { v.organizationId(); }
  void m97(System.InstallContext v, Integer p0) { v.organizationId(p0); }
  void m98(System.InstallContext v) { v.installerId(); }
  void m99(System.InstallContext v, Integer p0) { v.installerId(p0); }
  void m100(System.UninstallContext v) { v.organizationId(); }
  void m101(System.UninstallContext v, Integer p0) { v.organizationId(p0); }
  void m102(System.UninstallContext v) { v.uninstallerId(); }
  void m103(System.UninstallContext v, Integer p0) { v.uninstallerId(p0); }
  void m104(UninstallHandler p0) { System.Test.testUninstall(p0); }
  void m105(UninstallHandler p0, Integer p1) { System.Test.testUninstall(p0, p1); }
  void m106() { System.Test.testUninstall(); }
  void m107(Long p0) { System.Test.testUninstall(p0); }
  void m108(System.UninstallHandler p0, Integer p1) { System.Test.testUninstall(p0, p1); }
  void m109(InstallHandler p0, Version p1) { System.Test.testInstall(p0, p1); }
  void m110(InstallHandler p0, Version p1, Integer p2) { System.Test.testInstall(p0, p1, p2); }
  void m111(InstallHandler p0) { System.Test.testInstall(p0); }
  void m112(Long p0, Version p1) { System.Test.testInstall(p0, p1); }
  void m113(Double p0, Version p1) { System.Test.testInstall(p0, p1); }
  void m114(InstallHandler p0, Version p1, Boolean p2) { System.Test.testInstall(p0, p1, p2); }
  void m115(InstallHandler p0, Version p1, Boolean p2, Integer p3) { System.Test.testInstall(p0, p1, p2, p3); }
  void m116(Long p0, Version p1, Boolean p2) { System.Test.testInstall(p0, p1, p2); }
  void m117(System.InstallHandler p0) { System.Test.testInstall(p0); }
  void m118(System.InstallHandler p0, System.Version p1, Boolean p2, Integer p3) { System.Test.testInstall(p0, p1, p2, p3); }
  void m119(String p0, String p1) { Invocable.Action.createCustomAction(p0, p1); }
  void m120(String p0, String p1, Integer p2) { Invocable.Action.createCustomAction(p0, p1, p2); }
  void m121(String p0) { Invocable.Action.createCustomAction(p0); }
  void m122(Long p0, String p1) { Invocable.Action.createCustomAction(p0, p1); }
  void m123(Double p0, String p1) { Invocable.Action.createCustomAction(p0, p1); }
  void m124(String p0, String p1, String p2) { Invocable.Action.createCustomAction(p0, p1, p2); }
  void m125(String p0, String p1, String p2, Integer p3) { Invocable.Action.createCustomAction(p0, p1, p2, p3); }
  void m126(Long p0, String p1, String p2) { Invocable.Action.createCustomAction(p0, p1, p2); }
  void m127(String p0, String p1, String p2, String p3) { Invocable.Action.createCustomAction(p0, p1, p2, p3); }
  void m128(String p0, String p1, String p2, String p3, Integer p4) { Invocable.Action.createCustomAction(p0, p1, p2, p3, p4); }
  void m129(Long p0, String p1, String p2, String p3) { Invocable.Action.createCustomAction(p0, p1, p2, p3); }
  void m130(String p0) { Invocable.Action.createStandardAction(p0); }
  void m131(String p0, Integer p1) { Invocable.Action.createStandardAction(p0, p1); }
  void m132() { Invocable.Action.createStandardAction(); }
  void m133(Long p0) { Invocable.Action.createStandardAction(p0); }
  void m134(String p0, String p1) { Invocable.Action.createStandardAction(p0, p1); }
  void m135(String p0, String p1, Integer p2) { Invocable.Action.createStandardAction(p0, p1, p2); }
  void m136(Long p0, String p1) { Invocable.Action.createStandardAction(p0, p1); }
  void m137(Invocable.Action v, String p0, Object p1) { v.setInvocationParameter(p0, p1); }
  void m138(Invocable.Action v, String p0, Object p1, Integer p2) { v.setInvocationParameter(p0, p1, p2); }
  void m139(Invocable.Action v, String p0) { v.setInvocationParameter(p0); }
  void m140(Invocable.Action v, Long p0, Object p1) { v.setInvocationParameter(p0, p1); }
  void m141(Invocable.Action v, Double p0, Object p1) { v.setInvocationParameter(p0, p1); }
  void m142(Invocable.Action v) { v.addInvocation(); }
  void m143(Invocable.Action v, Integer p0) { v.addInvocation(p0); }
  void m144(Invocable.Action v) { v.clearInvocations(); }
  void m145(Invocable.Action v, Integer p0) { v.clearInvocations(p0); }
  void m146(Invocable.Action v, List<Map<String,Object>> p0) { v.setInvocations(p0); }
  void m147(Invocable.Action v, List<Map<String,Object>> p0, Integer p1) { v.setInvocations(p0, p1); }
  void m148(Invocable.Action v) { v.setInvocations(); }
  void m149(Invocable.Action v, Long p0) { v.setInvocations(p0); }
  void m150(Invocable.Action v) { v.invoke(); }
  void m151(Invocable.Action v, Integer p0) { v.invoke(p0); }
  void m152(Invocable.Action.Result v) { v.isSuccess(); }
  void m153(Invocable.Action.Result v, Integer p0) { v.isSuccess(p0); }
  void m154(Invocable.Action.Result v) { v.getErrors(); }
  void m155(Invocable.Action.Result v, Integer p0) { v.getErrors(p0); }
  void m156(Invocable.Action.Result v) { v.getOutputParameters(); }
  void m157(Invocable.Action.Result v, Integer p0) { v.getOutputParameters(p0); }
  void m158(Invocable.Action.Error v) { v.getCode(); }
  void m159(Invocable.Action.Error v, Integer p0) { v.getCode(p0); }
  void m160(Invocable.Action.Error v) { v.getMessage(); }
  void m161(Invocable.Action.Error v, Integer p0) { v.getMessage(p0); }
  void m162(Object p0) { System.JSON.serialize(p0); }
  void m163(Object p0, Integer p1) { System.JSON.serialize(p0, p1); }
  void m164() { System.JSON.serialize(); }
  void m165(Object p0, Boolean p1) { System.JSON.serialize(p0, p1); }
  void m166(Object p0, Boolean p1, Integer p2) { System.JSON.serialize(p0, p1, p2); }
  void m167(Object p0, Long p1) { System.JSON.serialize(p0, p1); }
  void m168(Object p0) { System.JSON.serializePretty(p0); }
  void m169(Object p0, Integer p1) { System.JSON.serializePretty(p0, p1); }
  void m170() { System.JSON.serializePretty(); }
  void m171(Object p0, Boolean p1) { System.JSON.serializePretty(p0, p1); }
  void m172(Object p0, Boolean p1, Integer p2) { System.JSON.serializePretty(p0, p1, p2); }
  void m173(Object p0, Long p1) { System.JSON.serializePretty(p0, p1); }
  void m174(String p0) { System.JSON.deserializeUntyped(p0); }
  void m175(String p0, Integer p1) { System.JSON.deserializeUntyped(p0, p1); }
  void m176() { System.JSON.deserializeUntyped(); }
  void m177(Long p0) { System.JSON.deserializeUntyped(p0); }
  void m178(String p0, System.Type p1) { System.JSON.deserialize(p0, p1); }
  void m179(String p0, System.Type p1, Integer p2) { System.JSON.deserialize(p0, p1, p2); }
  void m180(String p0) { System.JSON.deserialize(p0); }
  void m181(Long p0, System.Type p1) { System.JSON.deserialize(p0, p1); }
  void m182(Double p0, System.Type p1) { System.JSON.deserialize(p0, p1); }
  void m183(String p0, System.Type p1) { System.JSON.deserializeStrict(p0, p1); }
  void m184(String p0, System.Type p1, Integer p2) { System.JSON.deserializeStrict(p0, p1, p2); }
  void m185(String p0) { System.JSON.deserializeStrict(p0); }
  void m186(Long p0, System.Type p1) { System.JSON.deserializeStrict(p0, p1); }
  void m187(Double p0, System.Type p1) { System.JSON.deserializeStrict(p0, p1); }
  void m188(System.JSONGenerator v) { v.close(); }
  void m189(System.JSONGenerator v, Integer p0) { v.close(p0); }
  void m190(System.JSONGenerator v) { v.getAsString(); }
  void m191(System.JSONGenerator v, Integer p0) { v.getAsString(p0); }
  void m192(System.JSONGenerator v) { v.isClosed(); }
  void m193(System.JSONGenerator v, Integer p0) { v.isClosed(p0); }
  void m194(System.JSONGenerator v) { v.writeStartObject(); }
  void m195(System.JSONGenerator v, Integer p0) { v.writeStartObject(p0); }
  void m196(System.JSONGenerator v) { v.writeEndObject(); }
  void m197(System.JSONGenerator v, Integer p0) { v.writeEndObject(p0); }
  void m198(System.JSONGenerator v) { v.writeStartArray(); }
  void m199(System.JSONGenerator v, Integer p0) { v.writeStartArray(p0); }
}
// next class
public class Sb_Nb_Call_10C {
  void m0(System.JSONGenerator v) { v.writeEndArray(); }
  void m1(System.JSONGenerator v, Integer p0) { v.writeEndArray(p0); }
  void m2(System.JSONGenerator v) { v.writeNull(); }
  void m3(System.JSONGenerator v, Integer p0) { v.writeNull(p0); }
  void m4(System.JSONGenerator v, String p0) { v.writeFieldName(p0); }
  void m5(System.JSONGenerator v, String p0, Integer p1) { v.writeFieldName(p0, p1); }
  void m6(System.JSONGenerator v) { v.writeFieldName(); }
  void m7(System.JSONGenerator v, Long p0) { v.writeFieldName(p0); }
  void m8(System.JSONGenerator v, String p0) { v.writeNullField(p0); }
  void m9(System.JSONGenerator v, String p0, Integer p1) { v.writeNullField(p0, p1); }
  void m10(System.JSONGenerator v) { v.writeNullField(); }
  void m11(System.JSONGenerator v, Long p0) { v.writeNullField(p0); }
  void m12(System.JSONGenerator v, String p0) { v.writeString(p0); }
  void m13(System.JSONGenerator v, String p0, Integer p1) { v.writeString(p0, p1); }
  void m14(System.JSONGenerator v) { v.writeString(); }
  void m15(System.JSONGenerator v, Long p0) { v.writeString(p0); }
  void m16(System.JSONGenerator v, String p0, String p1) { v.writeStringField(p0, p1); }
  void m17(System.JSONGenerator v, String p0, String p1, Integer p2) { v.writeStringField(p0, p1, p2); }
  void m18(System.JSONGenerator v, String p0) { v.writeStringField(p0); }
  void m19(System.JSONGenerator v, Long p0, String p1) { v.writeStringField(p0, p1); }
  void m20(System.JSONGenerator v, Double p0, String p1) { v.writeStringField(p0, p1); }
  void m21(System.JSONGenerator v, Integer p0) { v.writeNumber(p0); }
  void m22(System.JSONGenerator v, Integer p0, Integer p1) { v.writeNumber(p0, p1); }
  void m23(System.JSONGenerator v) { v.writeNumber(); }
  void m24(System.JSONGenerator v, Time p0) { v.writeNumber(p0); }
  void m25(System.JSONGenerator v, Long p0, Integer p1) { v.writeNumber(p0, p1); }
  void m26(System.JSONGenerator v, String p0, Integer p1) { v.writeNumberField(p0, p1); }
  void m27(System.JSONGenerator v, String p0, Integer p1, Integer p2) { v.writeNumberField(p0, p1, p2); }
  void m28(System.JSONGenerator v, String p0) { v.writeNumberField(p0); }
  void m29(System.JSONGenerator v, Long p0, Integer p1) { v.writeNumberField(p0, p1); }
  void m30(System.JSONGenerator v, Double p0, Integer p1) { v.writeNumberField(p0, p1); }
  void m31(System.JSONGenerator v, String p0, Long p1, Integer p2) { v.writeNumberField(p0, p1, p2); }
  void m32(System.JSONGenerator v, Boolean p0) { v.writeBoolean(p0); }
  void m33(System.JSONGenerator v, Boolean p0, Integer p1) { v.writeBoolean(p0, p1); }
  void m34(System.JSONGenerator v) { v.writeBoolean(); }
  void m35(System.JSONGenerator v, Long p0) { v.writeBoolean(p0); }
  void m36(System.JSONGenerator v, String p0, Boolean p1) { v.writeBooleanField(p0, p1); }
  void m37(System.JSONGenerator v, String p0, Boolean p1, Integer p2) { v.writeBooleanField(p0, p1, p2); }
  void m38(System.JSONGenerator v, String p0) { v.writeBooleanField(p0); }
  void m39(System.JSONGenerator v, Long p0, Boolean p1) { v.writeBooleanField(p0, p1); }
  void m40(System.JSONGenerator v, Double p0, Boolean p1) { v.writeBooleanField(p0, p1); }
  void m41(System.JSONGenerator v, Date p0) { v.writeDate(p0); }
  void m42(System.JSONGenerator v, Date p0, Integer p1) { v.writeDate(p0, p1); }
  void m43(System.JSONGenerator v) { v.writeDate(); }
  void m44(System.JSONGenerator v, Long p0) { v.writeDate(p0); }
  void m45(System.JSONGenerator v, String p0, Date p1) { v.writeDateField(p0, p1); }
  void m46(System.JSONGenerator v, String p0, Date p1, Integer p2) { v.writeDateField(p0, p1, p2); }
  void m47(System.JSONGenerator v, String p0) { v.writeDateField(p0); }
  void m48(System.JSONGenerator v, Long p0, Date p1) { v.writeDateField(p0, p1); }
  void m49(System.JSONGenerator v, Double p0, Date p1) { v.writeDateField(p0, p1); }
  void m50(System.JSONGenerator v, Datetime p0) { v.writeDateTime(p0); }
  void m51(System.JSONGenerator v, Datetime p0, Integer p1) { v.writeDateTime(p0, p1); }
  void m52(System.JSONGenerator v) { v.writeDateTime(); }
  void m53(System.JSONGenerator v, Long p0) { v.writeDateTime(p0); }
  void m54(System.JSONGenerator v, String p0, Datetime p1) { v.writeDateTimeField(p0, p1); }
  void m55(System.JSONGenerator v, String p0, Datetime p1, Integer p2) { v.writeDateTimeField(p0, p1, p2); }
  void m56(System.JSONGenerator v, String p0) { v.writeDateTimeField(p0); }
  void m57(System.JSONGenerator v, Long p0, Datetime p1) { v.writeDateTimeField(p0, p1); }
  void m58(System.JSONGenerator v, Double p0, Datetime p1) { v.writeDateTimeField(p0, p1); }
  void m59(System.JSONGenerator v, Time p0) { v.writeTime(p0); }
  void m60(System.JSONGenerator v, Time p0, Integer p1) { v.writeTime(p0, p1); }
  void m61(System.JSONGenerator v) { v.writeTime(); }
  void m62(System.JSONGenerator v, Long p0) { v.writeTime(p0); }
  void m63(System.JSONGenerator v, String p0, Time p1) { v.writeTimeField(p0, p1); }
  void m64(System.JSONGenerator v, String p0, Time p1, Integer p2) { v.writeTimeField(p0, p1, p2); }
  void m65(System.JSONGenerator v, String p0) { v.writeTimeField(p0); }
  void m66(System.JSONGenerator v, Long p0, Time p1) { v.writeTimeField(p0, p1); }
  void m67(System.JSONGenerator v, Double p0, Time p1) { v.writeTimeField(p0, p1); }
  void m68(System.JSONGenerator v, Id p0) { v.writeId(p0); }
  void m69(System.JSONGenerator v, Id p0, Integer p1) { v.writeId(p0, p1); }
  void m70(System.JSONGenerator v) { v.writeId(); }
  void m71(System.JSONGenerator v, Long p0) { v.writeId(p0); }
  void m72(System.JSONGenerator v, String p0, Integer p1) { v.writeId(p0, p1); }
  void m73(System.JSONGenerator v, String p0, Id p1) { v.writeIdField(p0, p1); }
  void m74(System.JSONGenerator v, String p0, Id p1, Integer p2) { v.writeIdField(p0, p1, p2); }
  void m75(System.JSONGenerator v, String p0) { v.writeIdField(p0); }
  void m76(System.JSONGenerator v, Long p0, Id p1) { v.writeIdField(p0, p1); }
  void m77(System.JSONGenerator v, Double p0, Id p1) { v.writeIdField(p0, p1); }
  void m78(System.JSONGenerator v, String p0, String p1, Integer p2) { v.writeIdField(p0, p1, p2); }
  void m79(System.JSONGenerator v, Blob p0) { v.writeBlob(p0); }
  void m80(System.JSONGenerator v, Blob p0, Integer p1) { v.writeBlob(p0, p1); }
  void m81(System.JSONGenerator v) { v.writeBlob(); }
  void m82(System.JSONGenerator v, Long p0) { v.writeBlob(p0); }
  void m83(System.JSONGenerator v, String p0, Blob p1) { v.writeBlobField(p0, p1); }
  void m84(System.JSONGenerator v, String p0, Blob p1, Integer p2) { v.writeBlobField(p0, p1, p2); }
  void m85(System.JSONGenerator v, String p0) { v.writeBlobField(p0); }
  void m86(System.JSONGenerator v, Long p0, Blob p1) { v.writeBlobField(p0, p1); }
  void m87(System.JSONGenerator v, Double p0, Blob p1) { v.writeBlobField(p0, p1); }
  void m88(System.JSONGenerator v, Object p0) { v.writeObject(p0); }
  void m89(System.JSONGenerator v, Object p0, Integer p1) { v.writeObject(p0, p1); }
  void m90(System.JSONGenerator v) { v.writeObject(); }
  void m91(System.JSONGenerator v, String p0, Object p1) { v.writeObjectField(p0, p1); }
  void m92(System.JSONGenerator v, String p0, Object p1, Integer p2) { v.writeObjectField(p0, p1, p2); }
  void m93(System.JSONGenerator v, String p0) { v.writeObjectField(p0); }
  void m94(System.JSONGenerator v, Long p0, Object p1) { v.writeObjectField(p0, p1); }
  void m95(System.JSONGenerator v, Double p0, Object p1) { v.writeObjectField(p0, p1); }
  void m96(Boolean p0) { System.JSON.createGenerator(p0); }
  void m97(Boolean p0, Integer p1) { System.JSON.createGenerator(p0, p1); }
  void m98() { System.JSON.createGenerator(); }
  void m99(Long p0) { System.JSON.createGenerator(p0); }
  void m100(System.JSONParser v) { v.nextToken(); }
  void m101(System.JSONParser v, Integer p0) { v.nextToken(p0); }
  void m102(System.JSONParser v) { v.nextValue(); }
  void m103(System.JSONParser v, Integer p0) { v.nextValue(p0); }
  void m104(System.JSONParser v) { v.hasCurrentToken(); }
  void m105(System.JSONParser v, Integer p0) { v.hasCurrentToken(p0); }
  void m106(System.JSONParser v) { v.getCurrentToken(); }
  void m107(System.JSONParser v, Integer p0) { v.getCurrentToken(p0); }
  void m108(System.JSONParser v) { v.clearCurrentToken(); }
  void m109(System.JSONParser v, Integer p0) { v.clearCurrentToken(p0); }
  void m110(System.JSONParser v) { v.getCurrentName(); }
  void m111(System.JSONParser v, Integer p0) { v.getCurrentName(p0); }
  void m112(System.JSONParser v) { v.getText(); }
  void m113(System.JSONParser v, Integer p0) { v.getText(p0); }
  void m114(System.JSONParser v) { v.skipChildren(); }
  void m115(System.JSONParser v, Integer p0) { v.skipChildren(p0); }
  void m116(System.JSONParser v) { v.getIntegerValue(); }
  void m117(System.JSONParser v, Integer p0) { v.getIntegerValue(p0); }
  void m118(System.JSONParser v) { v.getLongValue(); }
  void m119(System.JSONParser v, Integer p0) { v.getLongValue(p0); }
  void m120(System.JSONParser v) { v.getDecimalValue(); }
  void m121(System.JSONParser v, Integer p0) { v.getDecimalValue(p0); }
  void m122(System.JSONParser v) { v.getDoubleValue(); }
  void m123(System.JSONParser v, Integer p0) { v.getDoubleValue(p0); }
  void m124(System.JSONParser v) { v.getBooleanValue(); }
  void m125(System.JSONParser v, Integer p0) { v.getBooleanValue(p0); }
  void m126(System.JSONParser v) { v.getDateValue(); }
  void m127(System.JSONParser v, Integer p0) { v.getDateValue(p0); }
  void m128(System.JSONParser v) { v.getDateTimeValue(); }
  void m129(System.JSONParser v, Integer p0) { v.getDateTimeValue(p0); }
  void m130(System.JSONParser v) { v.getTimeValue(); }
  void m131(System.JSONParser v, Integer p0) { v.getTimeValue(p0); }
  void m132(System.JSONParser v) { v.getIdValue(); }
  void m133(System.JSONParser v, Integer p0) { v.getIdValue(p0); }
  void m134(System.JSONParser v) { v.getBlobValue(); }
  void m135(System.JSONParser v, Integer p0) { v.getBlobValue(p0); }
  void m136(System.JSONParser v, System.Type p0) { v.readValueAs(p0); }
  void m137(System.JSONParser v, System.Type p0, Integer p1) { v.readValueAs(p0, p1); }
  void m138(System.JSONParser v) { v.readValueAs(); }
  void m139(System.JSONParser v, Long p0) { v.readValueAs(p0); }
  void m140(System.JSONParser v, System.Type p0) { v.readValueAsStrict(p0); }
  void m141(System.JSONParser v, System.Type p0, Integer p1) { v.readValueAsStrict(p0, p1); }
  void m142(System.JSONParser v) { v.readValueAsStrict(); }
  void m143(System.JSONParser v, Long p0) { v.readValueAsStrict(p0); }
  void m144(String p0) { System.JSON.createParser(p0); }
  void m145(String p0, Integer p1) { System.JSON.createParser(p0, p1); }
  void m146() { System.JSON.createParser(); }
  void m147(Long p0) { System.JSON.createParser(p0); }
  void m148(String p0, String p1) { System.Label.get(p0, p1); }
  void m149(String p0, String p1, Integer p2) { System.Label.get(p0, p1, p2); }
  void m150(String p0) { System.Label.get(p0); }
  void m151(Long p0, String p1) { System.Label.get(p0, p1); }
  void m152(Double p0, String p1) { System.Label.get(p0, p1); }
  void m153(String p0, String p1, String p2) { System.Label.get(p0, p1, p2); }
  void m154(String p0, String p1, String p2, Integer p3) { System.Label.get(p0, p1, p2, p3); }
  void m155(Long p0, String p1, String p2) { System.Label.get(p0, p1, p2); }
  void m156(String p0, String p1, String p2) { System.Label.translationExists(p0, p1, p2); }
  void m157(String p0, String p1, String p2, Integer p3) { System.Label.translationExists(p0, p1, p2, p3); }
  void m158(String p0, String p1) { System.Label.translationExists(p0, p1); }
  void m159(Long p0, String p1, String p2) { System.Label.translationExists(p0, p1, p2); }
  void m160(Double p0, String p1, String p2) { System.Label.translationExists(p0, p1, p2); }
  void m161(Database.LeadConvert v, Id p0) { v.setLeadId(p0); }
  void m162(Database.LeadConvert v, Id p0, Integer p1) { v.setLeadId(p0, p1); }
  void m163(Database.LeadConvert v) { v.setLeadId(); }
  void m164(Database.LeadConvert v, Long p0) { v.setLeadId(p0); }
  void m165(Database.LeadConvert v, String p0) { v.setConvertedStatus(p0); }
  void m166(Database.LeadConvert v, String p0, Integer p1) { v.setConvertedStatus(p0, p1); }
  void m167(Database.LeadConvert v) { v.setConvertedStatus(); }
  void m168(Database.LeadConvert v, Long p0) { v.setConvertedStatus(p0); }
  void m169(Database.LeadConvert v, Id p0) { v.setAccountId(p0); }
  void m170(Database.LeadConvert v, Id p0, Integer p1) { v.setAccountId(p0, p1); }
  void m171(Database.LeadConvert v) { v.setAccountId(); }
  void m172(Database.LeadConvert v, Long p0) { v.setAccountId(p0); }
  void m173(Database.LeadConvert v, Id p0) { v.setContactId(p0); }
  void m174(Database.LeadConvert v, Id p0, Integer p1) { v.setContactId(p0, p1); }
  void m175(Database.LeadConvert v) { v.setContactId(); }
  void m176(Database.LeadConvert v, Long p0) { v.setContactId(p0); }
  void m177(Database.LeadConvert v, Id p0) { v.setOpportunityId(p0); }
  void m178(Database.LeadConvert v, Id p0, Integer p1) { v.setOpportunityId(p0, p1); }
  void m179(Database.LeadConvert v) { v.setOpportunityId(); }
  void m180(Database.LeadConvert v, Long p0) { v.setOpportunityId(p0); }
  void m181(Database.LeadConvert v, String p0) { v.setOpportunityName(p0); }
  void m182(Database.LeadConvert v, String p0, Integer p1) { v.setOpportunityName(p0, p1); }
  void m183(Database.LeadConvert v) { v.setOpportunityName(); }
  void m184(Database.LeadConvert v, Long p0) { v.setOpportunityName(p0); }
  void m185(Database.LeadConvert v, Id p0) { v.setOwnerId(p0); }
  void m186(Database.LeadConvert v, Id p0, Integer p1) { v.setOwnerId(p0, p1); }
  void m187(Database.LeadConvert v) { v.setOwnerId(); }
  void m188(Database.LeadConvert v, Long p0) { v.setOwnerId(p0); }
  void m189(Database.LeadConvert v, Boolean p0) { v.setDoNotCreateOpportunity(p0); }
  void m190(Database.LeadConvert v, Boolean p0, Integer p1) { v.setDoNotCreateOpportunity(p0, p1); }
  void m191(Database.LeadConvert v) { v.setDoNotCreateOpportunity(); }
  void m192(Database.LeadConvert v, Long p0) { v.setDoNotCreateOpportunity(p0); }
  void m193(Database.LeadConvert v, Boolean p0) { v.setSendNotificationEmail(p0); }
  void m194(Database.LeadConvert v, Boolean p0, Integer p1) { v.setSendNotificationEmail(p0, p1); }
  void m195(Database.LeadConvert v) { v.setSendNotificationEmail(); }
  void m196(Database.LeadConvert v, Long p0) { v.setSendNotificationEmail(p0); }
  void m197(Database.LeadConvert v) { v.isSendNotificationEmail(); }
  void m198(Database.LeadConvert v, Integer p0) { v.isSendNotificationEmail(p0); }
  void m199(Database.LeadConvert v) { v.getLeadId(); }
}
// next class
public class Sb_Nb_Call_11C {
  void m0(Database.LeadConvert v, Integer p0) { v.getLeadId(p0); }
  void m1(Database.LeadConvert v) { v.getConvertedStatus(); }
  void m2(Database.LeadConvert v, Integer p0) { v.getConvertedStatus(p0); }
  void m3(Database.LeadConvert v) { v.getAccountId(); }
  void m4(Database.LeadConvert v, Integer p0) { v.getAccountId(p0); }
  void m5(Database.LeadConvert v) { v.getContactId(); }
  void m6(Database.LeadConvert v, Integer p0) { v.getContactId(p0); }
  void m7(Database.LeadConvert v) { v.getOpportunityId(); }
  void m8(Database.LeadConvert v, Integer p0) { v.getOpportunityId(p0); }
  void m9(Database.LeadConvert v) { v.getOpportunityName(); }
  void m10(Database.LeadConvert v, Integer p0) { v.getOpportunityName(p0); }
  void m11(Database.LeadConvert v) { v.getOwnerId(); }
  void m12(Database.LeadConvert v, Integer p0) { v.getOwnerId(p0); }
  void m13(Database.LeadConvert v) { v.isDoNotCreateOpportunity(); }
  void m14(Database.LeadConvert v, Integer p0) { v.isDoNotCreateOpportunity(p0); }
  void m15(Database.LeadConvert p0) { Database.convertLead(p0); }
  void m16(Database.LeadConvert p0, Integer p1) { Database.convertLead(p0, p1); }
  void m17() { Database.convertLead(); }
  void m18() { Database.convertLead(null); }
  void m19(Long p0) { Database.convertLead(p0); }
  void m20(Database.LeadConvert p0, Boolean p1, Integer p2) { Database.convertLead(p0, p1, p2); }
  void m21(Boolean p1) { Database.convertLead(null, p1); }
  void m22(Long p0, Boolean p1) { Database.convertLead(p0, p1); }
  void m23(Double p0, Boolean p1) { Database.convertLead(p0, p1); }
  void m24(List<Database.LeadConvert> p0, Boolean p1, Integer p2) { Database.convertLead(p0, p1, p2); }
  void m25(Database.LeadConvert p0, Boolean p1, System.AccessLevel p2) { Database.convertLead(p0, p1, p2); }
  void m26(Database.LeadConvert p0, Boolean p1, System.AccessLevel p2, Integer p3) { Database.convertLead(p0, p1, p2, p3); }
  void m27(Boolean p1, System.AccessLevel p2) { Database.convertLead(null, p1, p2); }
  void m28(Database.LeadConvert p0, Database.DMLOptions p1, System.AccessLevel p2, Integer p3) { Database.convertLead(p0, p1, p2, p3); }
  void m29(SObject p0, SObject p1) { Database.merge(p0, p1); }
  void m30(SObject p0, SObject p1, Integer p2) { Database.merge(p0, p1, p2); }
  void m31(SObject p0) { Database.merge(p0); }
  void m32(Long p0, SObject p1) { Database.merge(p0, p1); }
  void m33(Double p0, SObject p1) { Database.merge(p0, p1); }
  void m34(SObject p0) { Database.merge(p0, null); }
  void m35(SObject p0, SObject p1, Boolean p2) { Database.merge(p0, p1, p2); }
  void m36(SObject p0, SObject p1, Boolean p2, Integer p3) { Database.merge(p0, p1, p2, p3); }
  void m37(Long p0, SObject p1, Boolean p2) { Database.merge(p0, p1, p2); }
  void m38(SObject p0, Boolean p2) { Database.merge(p0, null, p2); }
  void m39(SObject p0, SObject p1, Boolean p2, System.AccessLevel p3) { Database.merge(p0, p1, p2, p3); }
  void m40(SObject p0, SObject p1, Boolean p2, System.AccessLevel p3, Integer p4) { Database.merge(p0, p1, p2, p3, p4); }
  void m41(Long p0, SObject p1, Boolean p2, System.AccessLevel p3) { Database.merge(p0, p1, p2, p3); }
  void m42(SObject p0, Boolean p2, System.AccessLevel p3) { Database.merge(p0, null, p2, p3); }
  void m43(SObject p0, Id p1, Boolean p2, System.AccessLevel p3, Integer p4) { Database.merge(p0, p1, p2, p3, p4); }
  void m44(Messaging.SingleEmailMessage v, List<String> p0) { v.setToAddresses(p0); }
  void m45(Messaging.SingleEmailMessage v, List<String> p0, Integer p1) { v.setToAddresses(p0, p1); }
  void m46(Messaging.SingleEmailMessage v) { v.setToAddresses(); }
  void m47(Messaging.SingleEmailMessage v, Long p0) { v.setToAddresses(p0); }
  void m48(Messaging.SingleEmailMessage v) { v.getToAddresses(); }
  void m49(Messaging.SingleEmailMessage v, Integer p0) { v.getToAddresses(p0); }
  void m50(Messaging.SingleEmailMessage v, List<String> p0) { v.setCcAddresses(p0); }
  void m51(Messaging.SingleEmailMessage v, List<String> p0, Integer p1) { v.setCcAddresses(p0, p1); }
  void m52(Messaging.SingleEmailMessage v) { v.setCcAddresses(); }
  void m53(Messaging.SingleEmailMessage v, Long p0) { v.setCcAddresses(p0); }
  void m54(Messaging.SingleEmailMessage v) { v.getCcAddresses(); }
  void m55(Messaging.SingleEmailMessage v, Integer p0) { v.getCcAddresses(p0); }
  void m56(Messaging.SingleEmailMessage v, List<String> p0) { v.setBccAddresses(p0); }
  void m57(Messaging.SingleEmailMessage v, List<String> p0, Integer p1) { v.setBccAddresses(p0, p1); }
  void m58(Messaging.SingleEmailMessage v) { v.setBccAddresses(); }
  void m59(Messaging.SingleEmailMessage v, Long p0) { v.setBccAddresses(p0); }
  void m60(Messaging.SingleEmailMessage v) { v.getBccAddresses(); }
  void m61(Messaging.SingleEmailMessage v, Integer p0) { v.getBccAddresses(p0); }
  void m62(Messaging.SingleEmailMessage v, List<Messaging.EmailFileAttachment> p0) { v.setFileAttachments(p0); }
  void m63(Messaging.SingleEmailMessage v, List<Messaging.EmailFileAttachment> p0, Integer p1) { v.setFileAttachments(p0, p1); }
  void m64(Messaging.SingleEmailMessage v) { v.setFileAttachments(); }
  void m65(Messaging.SingleEmailMessage v, Long p0) { v.setFileAttachments(p0); }
  void m66(Messaging.SingleEmailMessage v) { v.getFileAttachments(); }
  void m67(Messaging.SingleEmailMessage v, Integer p0) { v.getFileAttachments(p0); }
  void m68(Messaging.SingleEmailMessage v, String p0) { v.setSubject(p0); }
  void m69(Messaging.SingleEmailMessage v, String p0, Integer p1) { v.setSubject(p0, p1); }
  void m70(Messaging.SingleEmailMessage v) { v.setSubject(); }
  void m71(Messaging.SingleEmailMessage v, Long p0) { v.setSubject(p0); }
  void m72(Messaging.SingleEmailMessage v) { v.getSubject(); }
  void m73(Messaging.SingleEmailMessage v, Integer p0) { v.getSubject(p0); }
  void m74(Messaging.SingleEmailMessage v, String p0) { v.setPlainTextBody(p0); }
  void m75(Messaging.SingleEmailMessage v, String p0, Integer p1) { v.setPlainTextBody(p0, p1); }
  void m76(Messaging.SingleEmailMessage v) { v.setPlainTextBody(); }
  void m77(Messaging.SingleEmailMessage v, Long p0) { v.setPlainTextBody(p0); }
  void m78(Messaging.SingleEmailMessage v) { v.getPlainTextBody(); }
  void m79(Messaging.SingleEmailMessage v, Integer p0) { v.getPlainTextBody(p0); }
  void m80(Messaging.SingleEmailMessage v, String p0) { v.setHtmlBody(p0); }
  void m81(Messaging.SingleEmailMessage v, String p0, Integer p1) { v.setHtmlBody(p0, p1); }
  void m82(Messaging.SingleEmailMessage v) { v.setHtmlBody(); }
  void m83(Messaging.SingleEmailMessage v, Long p0) { v.setHtmlBody(p0); }
  void m84(Messaging.SingleEmailMessage v) { v.getHtmlBody(); }
  void m85(Messaging.SingleEmailMessage v, Integer p0) { v.getHtmlBody(p0); }
  void m86(Messaging.SingleEmailMessage v, String p0) { v.setReplyTo(p0); }
  void m87(Messaging.SingleEmailMessage v, String p0, Integer p1) { v.setReplyTo(p0, p1); }
  void m88(Messaging.SingleEmailMessage v) { v.setReplyTo(); }
  void m89(Messaging.SingleEmailMessage v, Long p0) { v.setReplyTo(p0); }
  void m90(Messaging.SingleEmailMessage v) { v.getReplyTo(); }
  void m91(Messaging.SingleEmailMessage v, Integer p0) { v.getReplyTo(p0); }
  void m92(Messaging.SingleEmailMessage v, String p0) { v.setSenderDisplayName(p0); }
  void m93(Messaging.SingleEmailMessage v, String p0, Integer p1) { v.setSenderDisplayName(p0, p1); }
  void m94(Messaging.SingleEmailMessage v) { v.setSenderDisplayName(); }
  void m95(Messaging.SingleEmailMessage v, Long p0) { v.setSenderDisplayName(p0); }
  void m96(Messaging.SingleEmailMessage v) { v.getSenderDisplayName(); }
  void m97(Messaging.SingleEmailMessage v, Integer p0) { v.getSenderDisplayName(p0); }
  void m98(Messaging.SingleEmailMessage v, String p0) { v.setCharset(p0); }
  void m99(Messaging.SingleEmailMessage v, String p0, Integer p1) { v.setCharset(p0, p1); }
  void m100(Messaging.SingleEmailMessage v) { v.setCharset(); }
  void m101(Messaging.SingleEmailMessage v, Long p0) { v.setCharset(p0); }
  void m102(Messaging.SingleEmailMessage v) { v.getCharset(); }
  void m103(Messaging.SingleEmailMessage v, Integer p0) { v.getCharset(p0); }
  void m104(Messaging.SingleEmailMessage v, Boolean p0) { v.setSaveAsActivity(p0); }
  void m105(Messaging.SingleEmailMessage v, Boolean p0, Integer p1) { v.setSaveAsActivity(p0, p1); }
  void m106(Messaging.SingleEmailMessage v) { v.setSaveAsActivity(); }
  void m107(Messaging.SingleEmailMessage v, Long p0) { v.setSaveAsActivity(p0); }
  void m108(Messaging.SingleEmailMessage v) { v.getSaveAsActivity(); }
  void m109(Messaging.SingleEmailMessage v, Integer p0) { v.getSaveAsActivity(p0); }
  void m110(Messaging.SingleEmailMessage v, Boolean p0) { v.setUseSignature(p0); }
  void m111(Messaging.SingleEmailMessage v, Boolean p0, Integer p1) { v.setUseSignature(p0, p1); }
  void m112(Messaging.SingleEmailMessage v) { v.setUseSignature(); }
  void m113(Messaging.SingleEmailMessage v, Long p0) { v.setUseSignature(p0); }
  void m114(Messaging.SingleEmailMessage v) { v.getUseSignature(); }
  void m115(Messaging.SingleEmailMessage v, Integer p0) { v.getUseSignature(p0); }
  void m116(Messaging.SingleEmailMessage v, Boolean p0) { v.setBccSender(p0); }
  void m117(Messaging.SingleEmailMessage v, Boolean p0, Integer p1) { v.setBccSender(p0, p1); }
  void m118(Messaging.SingleEmailMessage v) { v.setBccSender(); }
  void m119(Messaging.SingleEmailMessage v, Long p0) { v.setBccSender(p0); }
  void m120(Messaging.SingleEmailMessage v) { v.getBccSender(); }
  void m121(Messaging.SingleEmailMessage v, Integer p0) { v.getBccSender(p0); }
  void m122(Messaging.SingleEmailMessage v, Boolean p0) { v.setTreatTargetObjectAsRecipient(p0); }
  void m123(Messaging.SingleEmailMessage v, Boolean p0, Integer p1) { v.setTreatTargetObjectAsRecipient(p0, p1); }
  void m124(Messaging.SingleEmailMessage v) { v.setTreatTargetObjectAsRecipient(); }
  void m125(Messaging.SingleEmailMessage v, Long p0) { v.setTreatTargetObjectAsRecipient(p0); }
  void m126(Messaging.SingleEmailMessage v, Id p0) { v.setTargetObjectId(p0); }
  void m127(Messaging.SingleEmailMessage v, Id p0, Integer p1) { v.setTargetObjectId(p0, p1); }
  void m128(Messaging.SingleEmailMessage v) { v.setTargetObjectId(); }
  void m129(Messaging.SingleEmailMessage v, Long p0) { v.setTargetObjectId(p0); }
  void m130(Messaging.SingleEmailMessage v) { v.getTargetObjectId(); }
  void m131(Messaging.SingleEmailMessage v, Integer p0) { v.getTargetObjectId(p0); }
  void m132(Messaging.SingleEmailMessage v, Id p0) { v.setWhatId(p0); }
  void m133(Messaging.SingleEmailMessage v, Id p0, Integer p1) { v.setWhatId(p0, p1); }
  void m134(Messaging.SingleEmailMessage v) { v.setWhatId(); }
  void m135(Messaging.SingleEmailMessage v, Long p0) { v.setWhatId(p0); }
  void m136(Messaging.SingleEmailMessage v) { v.getWhatId(); }
  void m137(Messaging.SingleEmailMessage v, Integer p0) { v.getWhatId(p0); }
  void m138(Messaging.SingleEmailMessage v, Id p0) { v.setOrgWideEmailAddressId(p0); }
  void m139(Messaging.SingleEmailMessage v, Id p0, Integer p1) { v.setOrgWideEmailAddressId(p0, p1); }
  void m140(Messaging.SingleEmailMessage v) { v.setOrgWideEmailAddressId(); }
  void m141(Messaging.SingleEmailMessage v, Long p0) { v.setOrgWideEmailAddressId(p0); }
  void m142(Messaging.SingleEmailMessage v) { v.getOrgWideEmailAddressId(); }
  void m143(Messaging.SingleEmailMessage v, Integer p0) { v.getOrgWideEmailAddressId(p0); }
  void m144(Messaging.SingleEmailMessage v, Id p0) { v.setTemplateId(p0); }
  void m145(Messaging.SingleEmailMessage v, Id p0, Integer p1) { v.setTemplateId(p0, p1); }
  void m146(Messaging.SingleEmailMessage v) { v.setTemplateId(); }
  void m147(Messaging.SingleEmailMessage v, Long p0) { v.setTemplateId(p0); }
  void m148(Messaging.SingleEmailMessage v) { v.getTemplateId(); }
  void m149(Messaging.SingleEmailMessage v, Integer p0) { v.getTemplateId(p0); }
  void m150(Messaging.SendEmailError v) { v.getMessage(); }
  void m151(Messaging.SendEmailError v, Integer p0) { v.getMessage(p0); }
  void m152(Messaging.SendEmailError v) { v.getStatusCode(); }
  void m153(Messaging.SendEmailError v, Integer p0) { v.getStatusCode(p0); }
  void m154(Messaging.SendEmailError v) { v.getFields(); }
  void m155(Messaging.SendEmailError v, Integer p0) { v.getFields(p0); }
  void m156(Messaging.SendEmailError v) { v.getTargetObjectId(); }
  void m157(Messaging.SendEmailError v, Integer p0) { v.getTargetObjectId(p0); }
  void m158(Messaging.SendEmailError v) { v.toString(); }
  void m159(Messaging.SendEmailError v, Integer p0) { v.toString(p0); }
  void m160(Messaging.SendEmailResult v) { v.isSuccess(); }
  void m161(Messaging.SendEmailResult v, Integer p0) { v.isSuccess(p0); }
  void m162(Messaging.SendEmailResult v) { v.toString(); }
  void m163(Messaging.SendEmailResult v, Integer p0) { v.toString(p0); }
  void m164(Messaging.SendEmailResult v) { v.getErrors(); }
  void m165(Messaging.SendEmailResult v, Integer p0) { v.getErrors(p0); }
  void m166(List<Messaging.Email> p0) { System.Messaging.sendEmail(p0); }
  void m167(List<Messaging.Email> p0, Integer p1) { System.Messaging.sendEmail(p0, p1); }
  void m168() { System.Messaging.sendEmail(); }
  void m169(Long p0) { System.Messaging.sendEmail(p0); }
  void m170(List<Messaging.Email> p0, Boolean p1) { System.Messaging.sendEmail(p0, p1); }
  void m171(List<Messaging.Email> p0, Boolean p1, Integer p2) { System.Messaging.sendEmail(p0, p1, p2); }
  void m172(Long p0, Boolean p1) { System.Messaging.sendEmail(p0, p1); }
  void m173(Id p0, Id p1, Id p2) { System.Messaging.renderStoredEmailTemplate(p0, p1, p2); }
  void m174(Id p0, Id p1, Id p2, Integer p3) { System.Messaging.renderStoredEmailTemplate(p0, p1, p2, p3); }
  void m175(Id p0, Id p1) { System.Messaging.renderStoredEmailTemplate(p0, p1); }
  void m176(Long p0, Id p1, Id p2) { System.Messaging.renderStoredEmailTemplate(p0, p1, p2); }
  void m177(Double p0, Id p1, Id p2) { System.Messaging.renderStoredEmailTemplate(p0, p1, p2); }
  void m178(Id p0, Id p1, Id p2, Messaging.AttachmentRetrievalOption p3) { System.Messaging.renderStoredEmailTemplate(p0, p1, p2, p3); }
  void m179(Id p0, Id p1, Id p2, Messaging.AttachmentRetrievalOption p3, Integer p4) { System.Messaging.renderStoredEmailTemplate(p0, p1, p2, p3, p4); }
  void m180(Long p0, Id p1, Id p2, Messaging.AttachmentRetrievalOption p3) { System.Messaging.renderStoredEmailTemplate(p0, p1, p2, p3); }
  void m181(String p0, String p1) { System.Messaging.renderStoredEmailTemplate(p0, p1); }
  void m182(String p0, String p1, String p2, Messaging.AttachmentRetrievalOption p3, Integer p4) { System.Messaging.renderStoredEmailTemplate(p0, p1, p2, p3, p4); }
  void m183(String p0, String p1, String p2, Messaging.AttachmentRetrievalOption p3, Boolean p4) { System.Messaging.renderStoredEmailTemplate(p0, p1, p2, p3, p4); }
  void m184(String p0, String p1, String p2, Messaging.AttachmentRetrievalOption p3, Boolean p4, Integer p5) { System.Messaging.renderStoredEmailTemplate(p0, p1, p2, p3, p4, p5); }
  void m185(Integer p0) { System.Messaging.reserveSingleEmailCapacity(p0); }
  void m186(Integer p0, Integer p1) { System.Messaging.reserveSingleEmailCapacity(p0, p1); }
  void m187() { System.Messaging.reserveSingleEmailCapacity(); }
  void m188(Long p0) { System.Messaging.reserveSingleEmailCapacity(p0); }
  void m189() { System.Limits.getEmailInvocations(); }
  void m190(Integer p0) { System.Limits.getEmailInvocations(p0); }
  void m191() { System.Limits.getLimitEmailInvocations(); }
  void m192(Integer p0) { System.Limits.getLimitEmailInvocations(p0); }
  void m193(Metadata.DeployContainer v, Metadata.Metadata p0) { v.addMetadata(p0); }
  void m194(Metadata.DeployContainer v, Metadata.Metadata p0, Integer p1) { v.addMetadata(p0, p1); }
  void m195(Metadata.DeployContainer v) { v.addMetadata(); }
  void m196(Metadata.DeployContainer v, Long p0) { v.addMetadata(p0); }
  void m197(Metadata.DeployContainer v) { v.getMetadata(); }
  void m198(Metadata.DeployContainer v, Integer p0) { v.getMetadata(p0); }
  void m199(Metadata.DeployCallbackContext v) { v.getCallbackJobId(); }
}
// next class
public class Sb_Nb_Call_12C {
  void m0(Metadata.DeployCallbackContext v, Integer p0) { v.getCallbackJobId(p0); }
  void m1(Metadata.DeployContainer p0, Metadata.DeployCallback p1) { Metadata.Operations.enqueueDeployment(p0, p1); }
  void m2(Metadata.DeployContainer p0, Metadata.DeployCallback p1, Integer p2) { Metadata.Operations.enqueueDeployment(p0, p1, p2); }
  void m3(Metadata.DeployContainer p0) { Metadata.Operations.enqueueDeployment(p0); }
  void m4(Long p0, Metadata.DeployCallback p1) { Metadata.Operations.enqueueDeployment(p0, p1); }
  void m5(Double p0, Metadata.DeployCallback p1) { Metadata.Operations.enqueueDeployment(p0, p1); }
  void m6(Integer v) { v.format(); }
  void m7(Long v) { v.format(); }
  void m8(Double v) { v.format(); }
  void m9(Decimal v) { v.format(); }
  void m10(Decimal v, Integer p0) { v.format(p0); }
  void m11(System.OrgLimit v) { v.getName(); }
  void m12(System.OrgLimit v, Integer p0) { v.getName(p0); }
  void m13(System.OrgLimit v) { v.getLimit(); }
  void m14(System.OrgLimit v, Integer p0) { v.getLimit(p0); }
  void m15(System.OrgLimit v) { v.getValue(); }
  void m16(System.OrgLimit v, Integer p0) { v.getValue(p0); }
  void m17(System.OrgLimit v) { v.toString(); }
  void m18(System.OrgLimit v, Integer p0) { v.toString(p0); }
  void m19() { System.OrgLimits.getAll(); }
  void m20(Integer p0) { System.OrgLimits.getAll(p0); }
  void m21() { System.OrgLimits.getMap(); }
  void m22(Integer p0) { System.OrgLimits.getMap(p0); }
  void m23(SObject p0) { Database.emptyRecycleBin(p0); }
  void m24(SObject p0, Integer p1) { Database.emptyRecycleBin(p0, p1); }
  void m25() { Database.emptyRecycleBin(); }
  void m26() { Database.emptyRecycleBin(null); }
  void m27(Long p0) { Database.emptyRecycleBin(p0); }
  void m28(List<SObject> p0, Integer p1) { Database.emptyRecycleBin(p0, p1); }
  void m29(System.RestRequest v, String p0, String p1) { v.addHeader(p0, p1); }
  void m30(System.RestRequest v, String p0, String p1, Integer p2) { v.addHeader(p0, p1, p2); }
  void m31(System.RestRequest v, String p0) { v.addHeader(p0); }
  void m32(System.RestRequest v, Long p0, String p1) { v.addHeader(p0, p1); }
  void m33(System.RestRequest v, Double p0, String p1) { v.addHeader(p0, p1); }
  void m34(System.RestRequest v, String p0, String p1) { v.addParameter(p0, p1); }
  void m35(System.RestRequest v, String p0, String p1, Integer p2) { v.addParameter(p0, p1, p2); }
  void m36(System.RestRequest v, String p0) { v.addParameter(p0); }
  void m37(System.RestRequest v, Long p0, String p1) { v.addParameter(p0, p1); }
  void m38(System.RestRequest v, Double p0, String p1) { v.addParameter(p0, p1); }
  void m39(System.RestRequest v, Object p0) { v.equals(p0); }
  void m40(System.RestRequest v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m41(System.RestRequest v) { v.equals(); }
  void m42(System.RestRequest v) { v.hashCode(); }
  void m43(System.RestRequest v, Integer p0) { v.hashCode(p0); }
  void m44(System.RestRequest v) { v.toString(); }
  void m45(System.RestRequest v, Integer p0) { v.toString(p0); }
  void m46(System.RestResponse v, String p0, String p1) { v.addHeader(p0, p1); }
  void m47(System.RestResponse v, String p0, String p1, Integer p2) { v.addHeader(p0, p1, p2); }
  void m48(System.RestResponse v, String p0) { v.addHeader(p0); }
  void m49(System.RestResponse v, Long p0, String p1) { v.addHeader(p0, p1); }
  void m50(System.RestResponse v, Double p0, String p1) { v.addHeader(p0, p1); }
  void m51(System.RestResponse v, Object p0) { v.equals(p0); }
  void m52(System.RestResponse v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m53(System.RestResponse v) { v.equals(); }
  void m54(System.RestResponse v) { v.hashCode(); }
  void m55(System.RestResponse v, Integer p0) { v.hashCode(p0); }
  void m56(System.RestResponse v) { v.toString(); }
  void m57(System.RestResponse v, Integer p0) { v.toString(p0); }
  void m58(List<Id> p0) { System.Test.setFixedSearchResults(p0); }
  void m59(List<Id> p0, Integer p1) { System.Test.setFixedSearchResults(p0, p1); }
  void m60() { System.Test.setFixedSearchResults(); }
  void m61(Long p0) { System.Test.setFixedSearchResults(p0); }
  void m62(List<String> p0, Integer p1) { System.Test.setFixedSearchResults(p0, p1); }
  void m63(String p0) { System.Search.query(p0); }
  void m64(String p0, Integer p1) { System.Search.query(p0, p1); }
  void m65() { System.Search.query(); }
  void m66(Long p0) { System.Search.query(p0); }
  void m67(String p0, System.AccessLevel p1) { System.Search.query(p0, p1); }
  void m68(String p0, System.AccessLevel p1, Integer p2) { System.Search.query(p0, p1, p2); }
  void m69(Long p0, System.AccessLevel p1) { System.Search.query(p0, p1); }
  void m70(AccessType p0, List<SObject> p1) { System.Security.stripInaccessible(p0, p1); }
  void m71(AccessType p0, List<SObject> p1, Integer p2) { System.Security.stripInaccessible(p0, p1, p2); }
  void m72(AccessType p0) { System.Security.stripInaccessible(p0); }
  void m73(Long p0, List<SObject> p1) { System.Security.stripInaccessible(p0, p1); }
  void m74(Double p0, List<SObject> p1) { System.Security.stripInaccessible(p0, p1); }
  void m75(AccessType p0, List<SObject> p1, Boolean p2) { System.Security.stripInaccessible(p0, p1, p2); }
  void m76(AccessType p0, List<SObject> p1, Boolean p2, Integer p3) { System.Security.stripInaccessible(p0, p1, p2, p3); }
  void m77(Long p0, List<SObject> p1, Boolean p2) { System.Security.stripInaccessible(p0, p1, p2); }
  void m78(System.AccessType p0) { System.Security.stripInaccessible(p0); }
  void m79(System.AccessType p0, List<SObject> p1, Boolean p2, Integer p3) { System.Security.stripInaccessible(p0, p1, p2, p3); }
  void m80(System.AccessType p0, List<SObject> p1, Boolean p2, Id p3) { System.Security.stripInaccessible(p0, p1, p2, p3); }
  void m81(System.AccessType p0, List<SObject> p1, Boolean p2, Id p3, Integer p4) { System.Security.stripInaccessible(p0, p1, p2, p3, p4); }
  void m82(System.SObjectAccessDecision v) { v.getRecords(); }
  void m83(System.SObjectAccessDecision v, Integer p0) { v.getRecords(p0); }
  void m84(System.SObjectAccessDecision v) { v.getRemovedFields(); }
  void m85(System.SObjectAccessDecision v, Integer p0) { v.getRemovedFields(p0); }
  void m86(System.SObjectAccessDecision v) { v.getModifiedIndexes(); }
  void m87(System.SObjectAccessDecision v, Integer p0) { v.getModifiedIndexes(p0); }
  void m88() { System.Network.communitiesLanding(); }
  void m89(Integer p0) { System.Network.communitiesLanding(p0); }
  void m90(String p0, String p1) { System.Network.forwardToAuthPage(p0, p1); }
  void m91(String p0, String p1, Integer p2) { System.Network.forwardToAuthPage(p0, p1, p2); }
  void m92(String p0) { System.Network.forwardToAuthPage(p0); }
  void m93(Long p0, String p1) { System.Network.forwardToAuthPage(p0, p1); }
  void m94(Double p0, String p1) { System.Network.forwardToAuthPage(p0, p1); }
  void m95() { System.Network.forwardToAuthPage(); }
  void m96(Long p0) { System.Network.forwardToAuthPage(p0); }
  void m97(User p0, Contact p1, Account p2) { System.Network.createExternalUserAsync(p0, p1, p2); }
  void m98(User p0, Contact p1, Account p2, Integer p3) { System.Network.createExternalUserAsync(p0, p1, p2, p3); }
  void m99(User p0, Contact p1) { System.Network.createExternalUserAsync(p0, p1); }
  void m100(Long p0, Contact p1, Account p2) { System.Network.createExternalUserAsync(p0, p1, p2); }
  void m101(Double p0, Contact p1, Account p2) { System.Network.createExternalUserAsync(p0, p1, p2); }
  void m102(SObject p0, SObject p1, SObject p2, Integer p3) { System.Network.createExternalUserAsync(p0, p1, p2, p3); }
  void m103(SObject p0, SObject p1) { System.Network.createExternalUserAsync(p0, p1); }
  void m104() { System.Network.getNetworkId(); }
  void m105(Integer p0) { System.Network.getNetworkId(p0); }
  void m106(User p0, Id p1, String p2) { System.Site.createExternalUser(p0, p1, p2); }
  void m107(User p0, Id p1, String p2, Integer p3) { System.Site.createExternalUser(p0, p1, p2, p3); }
  void m108(User p0, Id p1) { System.Site.createExternalUser(p0, p1); }
  void m109(Long p0, Id p1, String p2) { System.Site.createExternalUser(p0, p1, p2); }
  void m110(Double p0, Id p1, String p2) { System.Site.createExternalUser(p0, p1, p2); }
  void m111(User p0, String p1, String p2, Integer p3) { System.Site.createExternalUser(p0, p1, p2, p3); }
  void m112(User p0) { System.Site.createExternalUser(p0); }
  void m113(Long p0, Id p1) { System.Site.createExternalUser(p0, p1); }
  void m114(Double p0, Id p1) { System.Site.createExternalUser(p0, p1); }
  void m115(User p0, Id p1, String p2, Boolean p3) { System.Site.createExternalUser(p0, p1, p2, p3); }
  void m116(User p0, Id p1, String p2, Boolean p3, Integer p4) { System.Site.createExternalUser(p0, p1, p2, p3, p4); }
  void m117(SObject p0) { System.Site.createExternalUser(p0); }
  void m118(SObject p0, String p1, String p2, Boolean p3, Integer p4) { System.Site.createExternalUser(p0, p1, p2, p3, p4); }
  void m119(User p0, Id p1, String p2) { System.Site.createPortalUser(p0, p1, p2); }
  void m120(User p0, Id p1, String p2, Integer p3) { System.Site.createPortalUser(p0, p1, p2, p3); }
  void m121(User p0, Id p1) { System.Site.createPortalUser(p0, p1); }
  void m122(Long p0, Id p1, String p2) { System.Site.createPortalUser(p0, p1, p2); }
  void m123(Double p0, Id p1, String p2) { System.Site.createPortalUser(p0, p1, p2); }
  void m124(User p0, Id p1, String p2, Boolean p3) { System.Site.createPortalUser(p0, p1, p2, p3); }
  void m125(User p0, Id p1, String p2, Boolean p3, Integer p4) { System.Site.createPortalUser(p0, p1, p2, p3, p4); }
  void m126(Long p0, Id p1, String p2, Boolean p3) { System.Site.createPortalUser(p0, p1, p2, p3); }
  void m127(User p0, String p1, String p2, Boolean p3, Integer p4) { System.Site.createPortalUser(p0, p1, p2, p3, p4); }
  void m128(SObject p0) { System.Site.createPortalUser(p0); }
  void m129(Long p0, String p1) { System.Site.createPortalUser(p0, p1); }
  void m130(Double p0, String p1) { System.Site.createPortalUser(p0, p1); }
  void m131(String p0, String p1, String p2) { System.Site.changePassword(p0, p1, p2); }
  void m132(String p0, String p1, String p2, Integer p3) { System.Site.changePassword(p0, p1, p2, p3); }
  void m133(String p0, String p1) { System.Site.changePassword(p0, p1); }
  void m134(Long p0, String p1, String p2) { System.Site.changePassword(p0, p1, p2); }
  void m135(Double p0, String p1, String p2) { System.Site.changePassword(p0, p1, p2); }
  void m136(String p0) { System.Site.changePassword(p0); }
  void m137(Long p0, String p1) { System.Site.changePassword(p0, p1); }
  void m138(Double p0, String p1) { System.Site.changePassword(p0, p1); }
  void m139() { System.Site.isPasswordExpired(); }
  void m140(Integer p0) { System.Site.isPasswordExpired(p0); }
  void m141(String p0) { System.Site.setExperienceId(p0); }
  void m142(String p0, Integer p1) { System.Site.setExperienceId(p0, p1); }
  void m143() { System.Site.setExperienceId(); }
  void m144(Long p0) { System.Site.setExperienceId(p0); }
  void m145(String p0) { System.Site.forgotPassword(p0); }
  void m146(String p0, Integer p1) { System.Site.forgotPassword(p0, p1); }
  void m147() { System.Site.forgotPassword(); }
  void m148(Long p0) { System.Site.forgotPassword(p0); }
  void m149(String p0, String p1) { System.Site.forgotPassword(p0, p1); }
  void m150(String p0, String p1, Integer p2) { System.Site.forgotPassword(p0, p1, p2); }
  void m151(Long p0, String p1) { System.Site.forgotPassword(p0, p1); }
  void m152(String p0, String p1, String p2) { System.Site.login(p0, p1, p2); }
  void m153(String p0, String p1, String p2, Integer p3) { System.Site.login(p0, p1, p2, p3); }
  void m154(String p0, String p1) { System.Site.login(p0, p1); }
  void m155(Long p0, String p1, String p2) { System.Site.login(p0, p1, p2); }
  void m156(Double p0, String p1, String p2) { System.Site.login(p0, p1, p2); }
  void m157() { System.Site.getName(); }
  void m158(Integer p0) { System.Site.getName(p0); }
  void m159() { System.Site.getSiteId(); }
  void m160(Integer p0) { System.Site.getSiteId(p0); }
  void m161() { System.Site.isLoginEnabled(); }
  void m162(Integer p0) { System.Site.isLoginEnabled(p0); }
  void m163() { System.Site.getPathPrefix(); }
  void m164(Integer p0) { System.Site.getPathPrefix(p0); }
  void m165() { System.Site.getAdminEmail(); }
  void m166(Integer p0) { System.Site.getAdminEmail(p0); }
  void m167() { System.Site.getAdminId(); }
  void m168(Integer p0) { System.Site.getAdminId(p0); }
  void m169() { System.Site.getDomain(); }
  void m170(Integer p0) { System.Site.getDomain(p0); }
  void m171() { System.Site.getMasterLabel(); }
  void m172(Integer p0) { System.Site.getMasterLabel(p0); }
  void m173() { System.Site.getOriginalUrl(); }
  void m174(Integer p0) { System.Site.getOriginalUrl(p0); }
  void m175() { System.Site.getSiteType(); }
  void m176(Integer p0) { System.Site.getSiteType(p0); }
  void m177() { System.Site.getBaseUrl(); }
  void m178(Integer p0) { System.Site.getBaseUrl(p0); }
  void m179() { System.Site.getBaseCustomUrl(); }
  void m180(Integer p0) { System.Site.getBaseCustomUrl(p0); }
  void m181() { System.Site.getBaseRequestUrl(); }
  void m182(Integer p0) { System.Site.getBaseRequestUrl(p0); }
  void m183() { System.Site.getBaseSecureUrl(); }
  void m184(Integer p0) { System.Site.getBaseSecureUrl(p0); }
  void m185() { System.Site.getErrorDescription(); }
  void m186(Integer p0) { System.Site.getErrorDescription(p0); }
  void m187() { System.Site.getErrorMessage(); }
  void m188(Integer p0) { System.Site.getErrorMessage(p0); }
  void m189() { System.Site.getTemplate(); }
  void m190(Integer p0) { System.Site.getTemplate(p0); }
  void m191() { System.Site.isRegistrationEnabled(); }
  void m192(Integer p0) { System.Site.isRegistrationEnabled(p0); }
  void m193(String p0) { System.Site.isValidUsername(p0); }
  void m194(String p0, Integer p1) { System.Site.isValidUsername(p0, p1); }
  void m195() { System.Site.isValidUsername(); }
  void m196(Long p0) { System.Site.isValidUsername(p0); }
  void m197(User p0, Id p1) { System.Site.setPortalUserAsAuthProvider(p0, p1); }
  void m198(User p0, Id p1, Integer p2) { System.Site.setPortalUserAsAuthProvider(p0, p1, p2); }
  void m199(User p0) { System.Site.setPortalUserAsAuthProvider(p0); }
}
// next class
public class Sb_Nb_Call_13C {
  void m0(Long p0, Id p1) { System.Site.setPortalUserAsAuthProvider(p0, p1); }
  void m1(Double p0, Id p1) { System.Site.setPortalUserAsAuthProvider(p0, p1); }
  void m2(SObject p0, String p1, Integer p2) { System.Site.setPortalUserAsAuthProvider(p0, p1, p2); }
  void m3(SObject p0) { System.Site.setPortalUserAsAuthProvider(p0); }
  void m4(Site.ExternalUserCreateException v) { v.getDisplayMessages(); }
  void m5(Site.ExternalUserCreateException v, Integer p0) { v.getDisplayMessages(p0); }
  void m6(SObject v, String p0) { v.get(p0); }
  void m7(SObject v, String p0, Integer p1) { v.get(p0, p1); }
  void m8(SObject v) { v.get(); }
  void m9(SObject v) { v.get(null); }
  void m10(SObject v, Long p0) { v.get(p0); }
  void m11(SObject v, Schema.SObjectField p0, Integer p1) { v.get(p0, p1); }
  void m12(SObject v, String p0) { v.isSet(p0); }
  void m13(SObject v, String p0, Integer p1) { v.isSet(p0, p1); }
  void m14(SObject v) { v.isSet(); }
  void m15(SObject v) { v.isSet(null); }
  void m16(SObject v, Long p0) { v.isSet(p0); }
  void m17(SObject v, Schema.SObjectField p0, Integer p1) { v.isSet(p0, p1); }
  void m18(SObject v, String p0, Object p1) { v.put(p0, p1); }
  void m19(SObject v, String p0, Object p1, Integer p2) { v.put(p0, p1, p2); }
  void m20(SObject v, String p0) { v.put(p0); }
  void m21(SObject v, Object p1) { v.put(null, p1); }
  void m22(SObject v, Long p0, Object p1) { v.put(p0, p1); }
  void m23(SObject v, Double p0, Object p1) { v.put(p0, p1); }
  void m24(SObject v, Schema.SObjectField p0, Object p1, Integer p2) { v.put(p0, p1, p2); }
  void m25(SObject v, Schema.SObjectField p0) { v.put(p0); }
  void m26(SObject v) { v.clone(); }
  void m27(SObject v, Integer p0) { v.clone(p0); }
  void m28(SObject v, Boolean p0, Integer p1) { v.clone(p0, p1); }
  void m29(SObject v, Long p0) { v.clone(p0); }
  void m30(SObject v, Boolean p0, Boolean p1) { v.clone(p0, p1); }
  void m31(SObject v, Boolean p0, Boolean p1, Integer p2) { v.clone(p0, p1, p2); }
  void m32(SObject v, Long p0, Boolean p1) { v.clone(p0, p1); }
  void m33(SObject v, Boolean p0, Boolean p1, Boolean p2) { v.clone(p0, p1, p2); }
  void m34(SObject v, Boolean p0, Boolean p1, Boolean p2, Integer p3) { v.clone(p0, p1, p2, p3); }
  void m35(SObject v, Long p0, Boolean p1, Boolean p2) { v.clone(p0, p1, p2); }
  void m36(SObject v, Boolean p0, Boolean p1, Boolean p2, Boolean p3) { v.clone(p0, p1, p2, p3); }
  void m37(SObject v, Boolean p0, Boolean p1, Boolean p2, Boolean p3, Integer p4) { v.clone(p0, p1, p2, p3, p4); }
  void m38(SObject v, Long p0, Boolean p1, Boolean p2, Boolean p3) { v.clone(p0, p1, p2, p3); }
  void m39(SObject v) { v.getPopulatedFieldsAsMap(); }
  void m40(SObject v, Integer p0) { v.getPopulatedFieldsAsMap(p0); }
  void m41(SObject v) { v.getSObjectType(); }
  void m42(SObject v, Integer p0) { v.getSObjectType(p0); }
  void m43(SObject v, Database.DmlOptions p0) { v.setOptions(p0); }
  void m44(SObject v, Database.DmlOptions p0, Integer p1) { v.setOptions(p0, p1); }
  void m45(SObject v) { v.setOptions(); }
  void m46(SObject v, Long p0) { v.setOptions(p0); }
  void m47(SObject v, Object p0, Integer p1) { v.setOptions(p0, p1); }
  void m48(SObject v, String p0, String p1) { v.addError(p0, p1); }
  void m49(SObject v, String p0, String p1, Integer p2) { v.addError(p0, p1, p2); }
  void m50(SObject v, String p0) { v.addError(p0); }
  void m51(SObject v, String p1) { v.addError(null, p1); }
  void m52(SObject v, Long p0, String p1) { v.addError(p0, p1); }
  void m53(SObject v, Double p0, String p1) { v.addError(p0, p1); }
  void m54(SObject v) { v.addError(); }
  void m55(SObject v) { v.addError(null); }
  void m56(SObject v, Long p0) { v.addError(p0); }
  void m57(SObject v, String p0, Boolean p1, Integer p2) { v.addError(p0, p1, p2); }
  void m58(SObject v, Schema.SObjectField p0, String p1, Boolean p2) { v.addError(p0, p1, p2); }
  void m59(SObject v, Schema.SObjectField p0, String p1, Boolean p2, Integer p3) { v.addError(p0, p1, p2, p3); }
  void m60(SObject v, String p1, Boolean p2) { v.addError(null, p1, p2); }
  void m61(SObject v, String p0, String p1, Boolean p2, Integer p3) { v.addError(p0, p1, p2, p3); }
  void m62(SObject v) { v.hasErrors(); }
  void m63(SObject v, Integer p0) { v.hasErrors(p0); }
  void m64(SObject v) { v.getErrors(); }
  void m65(SObject v, Integer p0) { v.getErrors(p0); }
  void m66(SObject v, String p0) { v.getSObject(p0); }
  void m67(SObject v, String p0, Integer p1) { v.getSObject(p0, p1); }
  void m68(SObject v) { v.getSObject(); }
  void m69(SObject v) { v.getSObject(null); }
  void m70(SObject v, Long p0) { v.getSObject(p0); }
  void m71(SObject v, Schema.SObjectField p0, Integer p1) { v.getSObject(p0, p1); }
  void m72(SObject v, String p0) { v.getSObjects(p0); }
  void m73(SObject v, String p0, Integer p1) { v.getSObjects(p0, p1); }
  void m74(SObject v) { v.getSObjects(); }
  void m75(SObject v) { v.getSObjects(null); }
  void m76(SObject v, Long p0) { v.getSObjects(p0); }
  void m77(SObject v, Schema.SObjectField p0, Integer p1) { v.getSObjects(p0, p1); }
  void m78(SObject v, String p0, SObject p1) { v.putSObject(p0, p1); }
  void m79(SObject v, String p0, SObject p1, Integer p2) { v.putSObject(p0, p1, p2); }
  void m80(SObject v, String p0) { v.putSObject(p0); }
  void m81(SObject v, SObject p1) { v.putSObject(null, p1); }
  void m82(SObject v, Long p0, SObject p1) { v.putSObject(p0, p1); }
  void m83(SObject v, Double p0, SObject p1) { v.putSObject(p0, p1); }
  void m84(SObject v, Schema.SObjectField p0, SObject p1, Integer p2) { v.putSObject(p0, p1, p2); }
  void m85(SObject v, Schema.SObjectField p0) { v.putSObject(p0); }
  void m86(SObject v) { v.toString(); }
  void m87(SObject v, Integer p0) { v.toString(p0); }
  void m88(SObject v, Object p0) { v.equals(p0); }
  void m89(SObject v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m90(SObject v) { v.equals(); }
  void m91(SObject v) { v.hashCode(); }
  void m92(SObject v, Integer p0) { v.hashCode(p0); }
  void m93(Schema.SObjectType v) { v.toString(); }
  void m94(Schema.SObjectType v, Integer p0) { v.toString(p0); }
  void m95(Schema.SObjectType v, Object p0) { v.equals(p0); }
  void m96(Schema.SObjectType v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m97(Schema.SObjectType v) { v.equals(); }
  void m98(Schema.SObjectType v) { v.hashCode(); }
  void m99(Schema.SObjectType v, Integer p0) { v.hashCode(p0); }
  void m100(String v, Integer p0) { v.getSObjectType(p0); }
  void m101(ApexPages.StandardController v) { v.getId(); }
  void m102(ApexPages.StandardController v, Integer p0) { v.getId(p0); }
  void m103(ApexPages.StandardController v) { v.getRecord(); }
  void m104(ApexPages.StandardController v, Integer p0) { v.getRecord(p0); }
  void m105(ApexPages.StandardController v) { v.view(); }
  void m106(ApexPages.StandardController v, Integer p0) { v.view(p0); }
  void m107(ApexPages.StandardController v) { v.cancel(); }
  void m108(ApexPages.StandardController v, Integer p0) { v.cancel(p0); }
  void m109(ApexPages.StandardController v) { v.edit(); }
  void m110(ApexPages.StandardController v, Integer p0) { v.edit(p0); }
  void m111(ApexPages.StandardController v) { v.save(); }
  void m112(ApexPages.StandardController v, Integer p0) { v.save(p0); }
  void m113(ApexPages.StandardController v, List<String> p0) { v.addFields(p0); }
  void m114(ApexPages.StandardController v, List<String> p0, Integer p1) { v.addFields(p0, p1); }
  void m115(ApexPages.StandardController v) { v.addFields(); }
  void m116(ApexPages.StandardController v, Long p0) { v.addFields(p0); }
  void m117(ApexPages.StandardSetController v) { v.getRecords(); }
  void m118(ApexPages.StandardSetController v, Integer p0) { v.getRecords(p0); }
  void m119(ApexPages.StandardSetController v) { v.getResultSize(); }
  void m120(ApexPages.StandardSetController v, Integer p0) { v.getResultSize(p0); }
  void m121(ApexPages.StandardSetController v) { v.getPageNumber(); }
  void m122(ApexPages.StandardSetController v, Integer p0) { v.getPageNumber(p0); }
  void m123(ApexPages.StandardSetController v) { v.getPageSize(); }
  void m124(ApexPages.StandardSetController v, Integer p0) { v.getPageSize(p0); }
  void m125(ApexPages.StandardSetController v) { v.getHasNext(); }
  void m126(ApexPages.StandardSetController v, Integer p0) { v.getHasNext(p0); }
  void m127(ApexPages.StandardSetController v) { v.getHasPrevious(); }
  void m128(ApexPages.StandardSetController v, Integer p0) { v.getHasPrevious(p0); }
  void m129(ApexPages.StandardSetController v) { v.getFilterId(); }
  void m130(ApexPages.StandardSetController v, Integer p0) { v.getFilterId(p0); }
  void m131(ApexPages.StandardSetController v, Integer p0) { v.setPageSize(p0); }
  void m132(ApexPages.StandardSetController v, Integer p0, Integer p1) { v.setPageSize(p0, p1); }
  void m133(ApexPages.StandardSetController v) { v.setPageSize(); }
  void m134(ApexPages.StandardSetController v, Long p0) { v.setPageSize(p0); }
  void m135(ApexPages.StandardSetController v, Integer p0) { v.setPageNumber(p0); }
  void m136(ApexPages.StandardSetController v, Integer p0, Integer p1) { v.setPageNumber(p0, p1); }
  void m137(ApexPages.StandardSetController v) { v.setPageNumber(); }
  void m138(ApexPages.StandardSetController v, Long p0) { v.setPageNumber(p0); }
  void m139(ApexPages.StandardSetController v) { v.next(); }
  void m140(ApexPages.StandardSetController v, Integer p0) { v.next(p0); }
  void m141(ApexPages.StandardSetController v) { v.previous(); }
  void m142(ApexPages.StandardSetController v, Integer p0) { v.previous(p0); }
  void m143(ApexPages.StandardSetController v) { v.first(); }
  void m144(ApexPages.StandardSetController v, Integer p0) { v.first(p0); }
  void m145(ApexPages.StandardSetController v) { v.last(); }
  void m146(ApexPages.StandardSetController v, Integer p0) { v.last(p0); }
  void m147(ApexPages.StandardSetController v) { v.getSelected(); }
  void m148(ApexPages.StandardSetController v, Integer p0) { v.getSelected(p0); }
  void m149(ApexPages.StandardSetController v, List<SObject> p0) { v.setSelected(p0); }
  void m150(ApexPages.StandardSetController v, List<SObject> p0, Integer p1) { v.setSelected(p0, p1); }
  void m151(ApexPages.StandardSetController v) { v.setSelected(); }
  void m152(ApexPages.StandardSetController v, Long p0) { v.setSelected(p0); }
  void m153(ApexPages.StandardSetController v) { v.cancel(); }
  void m154(ApexPages.StandardSetController v, Integer p0) { v.cancel(p0); }
  void m155(ApexPages.StandardSetController v) { v.save(); }
  void m156(ApexPages.StandardSetController v, Integer p0) { v.save(p0); }
  void m157(Type p0, StubProvider p1) { Test.createStub(p0, p1); }
  void m158(Type p0, StubProvider p1, Integer p2) { Test.createStub(p0, p1, p2); }
  void m159(Type p0) { Test.createStub(p0); }
  void m160(Long p0, StubProvider p1) { Test.createStub(p0, p1); }
  void m161(Double p0, StubProvider p1) { Test.createStub(p0, p1); }
  void m162(System.Type p0, System.StubProvider p1, Integer p2) { Test.createStub(p0, p1, p2); }
  void m163(System.Type p0) { Test.createStub(p0); }
  void m164(Object p0, Object p1) { System.Assert.areEqual(p0, p1); }
  void m165(Object p0, Object p1, Integer p2) { System.Assert.areEqual(p0, p1, p2); }
  void m166(Object p0) { System.Assert.areEqual(p0); }
  void m167(Object p0, Object p1, String p2) { System.Assert.areEqual(p0, p1, p2); }
  void m168(Object p0, Object p1, String p2, Integer p3) { System.Assert.areEqual(p0, p1, p2, p3); }
  void m169(Object p0, Object p1, Long p2) { System.Assert.areEqual(p0, p1, p2); }
  void m170(Object p0, Object p1) { System.Assert.areNotEqual(p0, p1); }
  void m171(Object p0, Object p1, Integer p2) { System.Assert.areNotEqual(p0, p1, p2); }
  void m172(Object p0) { System.Assert.areNotEqual(p0); }
  void m173(Object p0, Object p1, String p2) { System.Assert.areNotEqual(p0, p1, p2); }
  void m174(Object p0, Object p1, String p2, Integer p3) { System.Assert.areNotEqual(p0, p1, p2, p3); }
  void m175(Object p0, Object p1, Long p2) { System.Assert.areNotEqual(p0, p1, p2); }
  void m176(Boolean p0) { System.Assert.isTrue(p0); }
  void m177(Boolean p0, Integer p1) { System.Assert.isTrue(p0, p1); }
  void m178() { System.Assert.isTrue(); }
  void m179(Long p0) { System.Assert.isTrue(p0); }
  void m180(Boolean p0, String p1) { System.Assert.isTrue(p0, p1); }
  void m181(Boolean p0, String p1, Integer p2) { System.Assert.isTrue(p0, p1, p2); }
  void m182(Long p0, String p1) { System.Assert.isTrue(p0, p1); }
  void m183(Boolean p0) { System.Assert.isFalse(p0); }
  void m184(Boolean p0, Integer p1) { System.Assert.isFalse(p0, p1); }
  void m185() { System.Assert.isFalse(); }
  void m186(Long p0) { System.Assert.isFalse(p0); }
  void m187(Boolean p0, String p1) { System.Assert.isFalse(p0, p1); }
  void m188(Boolean p0, String p1, Integer p2) { System.Assert.isFalse(p0, p1, p2); }
  void m189(Long p0, String p1) { System.Assert.isFalse(p0, p1); }
  void m190(Object p0) { System.Assert.isNull(p0); }
  void m191(Object p0, Integer p1) { System.Assert.isNull(p0, p1); }
  void m192() { System.Assert.isNull(); }
  void m193(Object p0, String p1) { System.Assert.isNull(p0, p1); }
  void m194(Object p0, String p1, Integer p2) { System.Assert.isNull(p0, p1, p2); }
  void m195(Object p0, Long p1) { System.Assert.isNull(p0, p1); }
  void m196(Object p0) { System.Assert.isNotNull(p0); }
  void m197(Object p0, Integer p1) { System.Assert.isNotNull(p0, p1); }
  void m198() { System.Assert.isNotNull(); }
  void m199(Object p0, String p1) { System.Assert.isNotNull(p0, p1); }
}
// next class
public class Sb_Nb_Call_14C {
  void m0(Object p0, String p1, Integer p2) { System.Assert.isNotNull(p0, p1, p2); }
  void m1(Object p0, Long p1) { System.Assert.isNotNull(p0, p1); }
  void m2() { System.Assert.fail(); }
  void m3(Integer p0) { System.Assert.fail(p0); }
  void m4(String p0, Integer p1) { System.Assert.fail(p0, p1); }
  void m5(Long p0) { System.Assert.fail(p0); }
  void m6(Object p0, System.Type p1) { System.Assert.isInstanceOfType(p0, p1); }
  void m7(Object p0, System.Type p1, Integer p2) { System.Assert.isInstanceOfType(p0, p1, p2); }
  void m8(Object p0) { System.Assert.isInstanceOfType(p0); }
  void m9(Object p0, Long p1) { System.Assert.isInstanceOfType(p0, p1); }
  void m10(Object p0, Double p1) { System.Assert.isInstanceOfType(p0, p1); }
  void m11(Object p0, System.Type p1, String p2) { System.Assert.isInstanceOfType(p0, p1, p2); }
  void m12(Object p0, System.Type p1, String p2, Integer p3) { System.Assert.isInstanceOfType(p0, p1, p2, p3); }
  void m13(Object p0, Long p1, String p2) { System.Assert.isInstanceOfType(p0, p1, p2); }
  void m14(Object p0, System.Type p1) { System.Assert.isNotInstanceOfType(p0, p1); }
  void m15(Object p0, System.Type p1, Integer p2) { System.Assert.isNotInstanceOfType(p0, p1, p2); }
  void m16(Object p0) { System.Assert.isNotInstanceOfType(p0); }
  void m17(Object p0, Long p1) { System.Assert.isNotInstanceOfType(p0, p1); }
  void m18(Object p0, Double p1) { System.Assert.isNotInstanceOfType(p0, p1); }
  void m19(Object p0, System.Type p1, String p2) { System.Assert.isNotInstanceOfType(p0, p1, p2); }
  void m20(Object p0, System.Type p1, String p2, Integer p3) { System.Assert.isNotInstanceOfType(p0, p1, p2, p3); }
  void m21(Object p0, Long p1, String p2) { System.Assert.isNotInstanceOfType(p0, p1, p2); }
  void m22(System.AccessLevel v, System.AccessLevel p0) { v.equals(p0); }
  void m23(System.AccessLevel v, System.AccessLevel p0, Integer p1) { v.equals(p0, p1); }
  void m24(System.AccessLevel v) { v.equals(); }
  void m25(System.AccessLevel v) { v.toString(); }
  void m26(System.AccessLevel v, Integer p0) { v.toString(p0); }
  void m27(Object p0) { System.debug(p0); }
  void m28(Object p0, Integer p1) { System.debug(p0, p1); }
  void m29() { System.debug(); }
  void m30(System.LoggingLevel p0, Object p1) { System.debug(p0, p1); }
  void m31(System.LoggingLevel p0, Object p1, Integer p2) { System.debug(p0, p1, p2); }
  void m32(Long p0, Object p1) { System.debug(p0, p1); }
  void m33(LoggingLevel p0, Object p1, Integer p2) { System.debug(p0, p1, p2); }
  void m34(Object p0, Object p1) { System.equals(p0, p1); }
  void m35(Object p0, Object p1, Integer p2) { System.equals(p0, p1, p2); }
  void m36(Object p0) { System.equals(p0); }
  void m37(Object p0) { System.hashCode(p0); }
  void m38(Object p0, Integer p1) { System.hashCode(p0, p1); }
  void m39() { System.hashCode(); }
  void m40(Boolean p0) { System.assert(p0); }
  void m41(Boolean p0, Integer p1) { System.assert(p0, p1); }
  void m42() { System.assert(); }
  void m43(Long p0) { System.assert(p0); }
  void m44(Boolean p0, Object p1, Integer p2) { System.assert(p0, p1, p2); }
  void m45(Long p0, Object p1) { System.assert(p0, p1); }
  void m46(Double p0, Object p1) { System.assert(p0, p1); }
  void m47(Object p0, Object p1) { System.assertNotEquals(p0, p1); }
  void m48(Object p0, Object p1, Integer p2) { System.assertNotEquals(p0, p1, p2); }
  void m49(Object p0) { System.assertNotEquals(p0); }
  void m50(Object p0, Object p1, Object p2, Integer p3) { System.assertNotEquals(p0, p1, p2, p3); }
  void m51(Object p0, Object p1) { System.assertEquals(p0, p1); }
  void m52(Object p0, Object p1, Integer p2) { System.assertEquals(p0, p1, p2); }
  void m53(Object p0) { System.assertEquals(p0); }
  void m54(Object p0, Object p1, Object p2, Integer p3) { System.assertEquals(p0, p1, p2, p3); }
  void m55() { Test.getStandardPricebookId(); }
  void m56(Integer p0) { Test.getStandardPricebookId(p0); }
  void m57(Id p0, Datetime p1) { Test.setCreatedDate(p0, p1); }
  void m58(Id p0, Datetime p1, Integer p2) { Test.setCreatedDate(p0, p1, p2); }
  void m59(Id p0) { Test.setCreatedDate(p0); }
  void m60(Long p0, Datetime p1) { Test.setCreatedDate(p0, p1); }
  void m61(Double p0, Datetime p1) { Test.setCreatedDate(p0, p1); }
  void m62(Schema.SObjectType p0, String p1) { Test.loadData(p0, p1); }
  void m63(Schema.SObjectType p0, String p1, Integer p2) { Test.loadData(p0, p1, p2); }
  void m64(Schema.SObjectType p0) { Test.loadData(p0); }
  void m65(Long p0, String p1) { Test.loadData(p0, p1); }
  void m66(Double p0, String p1) { Test.loadData(p0, p1); }
  void m67(Id p0) { Test.calculatePermissionSetGroup(p0); }
  void m68(Id p0, Integer p1) { Test.calculatePermissionSetGroup(p0, p1); }
  void m69() { Test.calculatePermissionSetGroup(); }
  void m70() { Test.calculatePermissionSetGroup(null); }
  void m71(Long p0) { Test.calculatePermissionSetGroup(p0); }
  void m72(List<Id> p0, Integer p1) { Test.calculatePermissionSetGroup(p0, p1); }
  void m73(String p0) { System.Type.forName(p0); }
  void m74(String p0, Integer p1) { System.Type.forName(p0, p1); }
  void m75() { System.Type.forName(); }
  void m76(Long p0) { System.Type.forName(p0); }
  void m77(String p0, String p1) { System.Type.forName(p0, p1); }
  void m78(String p0, String p1, Integer p2) { System.Type.forName(p0, p1, p2); }
  void m79(Long p0, String p1) { System.Type.forName(p0, p1); }
  void m80(System.Type v) { v.getName(); }
  void m81(System.Type v, Integer p0) { v.getName(p0); }
  void m82(System.Type v) { v.toString(); }
  void m83(System.Type v, Integer p0) { v.toString(p0); }
  void m84(System.Type v, Object p0) { v.equals(p0); }
  void m85(System.Type v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m86(System.Type v) { v.equals(); }
  void m87(System.Type v, Type p0) { v.isAssignableFrom(p0); }
  void m88(System.Type v, Type p0, Integer p1) { v.isAssignableFrom(p0, p1); }
  void m89(System.Type v) { v.isAssignableFrom(); }
  void m90(System.Type v, Long p0) { v.isAssignableFrom(p0); }
  void m91(System.Type v, System.Type p0, Integer p1) { v.isAssignableFrom(p0, p1); }
  void m92(System.Type v) { v.hashCode(); }
  void m93(System.Type v, Integer p0) { v.hashCode(p0); }
  void m94(System.Type v) { v.newInstance(); }
  void m95(System.Type v, Integer p0) { v.newInstance(p0); }
  void m96(SObject p0) { Database.undelete(p0); }
  void m97(SObject p0, Integer p1) { Database.undelete(p0, p1); }
  void m98() { Database.undelete(); }
  void m99() { Database.undelete(null); }
  void m100(Long p0) { Database.undelete(p0); }
  void m101(SObject p0, Boolean p1) { Database.undelete(p0, p1); }
  void m102(SObject p0, Boolean p1, Integer p2) { Database.undelete(p0, p1, p2); }
  void m103(Boolean p1) { Database.undelete(null, p1); }
  void m104(Long p0, Boolean p1) { Database.undelete(p0, p1); }
  void m105(Id p0, Boolean p1, Integer p2) { Database.undelete(p0, p1, p2); }
  void m106(SObject p0, Boolean p1, System.AccessLevel p2) { Database.undelete(p0, p1, p2); }
  void m107(SObject p0, Boolean p1, System.AccessLevel p2, Integer p3) { Database.undelete(p0, p1, p2, p3); }
  void m108(Boolean p1, System.AccessLevel p2) { Database.undelete(null, p1, p2); }
  void m109(Id p0, Boolean p1, System.AccessLevel p2, Integer p3) { Database.undelete(p0, p1, p2, p3); }
  void m110(Database.UndeleteResult v) { v.getId(); }
  void m111(Database.UndeleteResult v, Integer p0) { v.getId(p0); }
  void m112(Database.UndeleteResult v) { v.isSuccess(); }
  void m113(Database.UndeleteResult v, Integer p0) { v.isSuccess(p0); }
  void m114(Database.UndeleteResult v) { v.getErrors(); }
  void m115(Database.UndeleteResult v, Integer p0) { v.getErrors(p0); }
  void m116(Database.UndeleteResult v) { v.toString(); }
  void m117(Database.UndeleteResult v, Integer p0) { v.toString(p0); }
  void m118() { System.Url.getOrgDomainUrl(); }
  void m119(Integer p0) { System.Url.getOrgDomainUrl(p0); }
  void m120() { System.Url.getSalesforceBaseUrl(); }
  void m121(Integer p0) { System.Url.getSalesforceBaseUrl(p0); }
  void m122(String p0, String p1) { System.Url.getFileFieldURL(p0, p1); }
  void m123(String p0, String p1, Integer p2) { System.Url.getFileFieldURL(p0, p1, p2); }
  void m124(String p0) { System.Url.getFileFieldURL(p0); }
  void m125(Long p0, String p1) { System.Url.getFileFieldURL(p0, p1); }
  void m126(Double p0, String p1) { System.Url.getFileFieldURL(p0, p1); }
  void m127(System.Url v) { v.getProtocol(); }
  void m128(System.Url v, Integer p0) { v.getProtocol(p0); }
  void m129(System.Url v) { v.getHost(); }
  void m130(System.Url v, Integer p0) { v.getHost(p0); }
  void m131(System.Url v) { v.getPort(); }
  void m132(System.Url v, Integer p0) { v.getPort(p0); }
  void m133(System.Url v) { v.getDefaultPort(); }
  void m134(System.Url v, Integer p0) { v.getDefaultPort(p0); }
  void m135(System.Url v) { v.getPath(); }
  void m136(System.Url v, Integer p0) { v.getPath(p0); }
  void m137(System.Url v) { v.getQuery(); }
  void m138(System.Url v, Integer p0) { v.getQuery(p0); }
  void m139(System.Url v) { v.getRef(); }
  void m140(System.Url v, Integer p0) { v.getRef(p0); }
  void m141(System.Url v) { v.getFile(); }
  void m142(System.Url v, Integer p0) { v.getFile(p0); }
  void m143(System.Url v) { v.getAuthority(); }
  void m144(System.Url v, Integer p0) { v.getAuthority(p0); }
  void m145(System.Url v) { v.getUserInfo(); }
  void m146(System.Url v, Integer p0) { v.getUserInfo(p0); }
  void m147(System.Url v) { v.toExternalForm(); }
  void m148(System.Url v, Integer p0) { v.toExternalForm(p0); }
  void m149(System.Url v) { v.toString(); }
  void m150(System.Url v, Integer p0) { v.toString(p0); }
  void m151(System.Url v, Object p0) { v.equals(p0); }
  void m152(System.Url v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m153(System.Url v) { v.equals(); }
  void m154(System.Url v) { v.hashCode(); }
  void m155(System.Url v, Integer p0) { v.hashCode(p0); }
  void m156() { System.UserInfo.getUserId(); }
  void m157(Integer p0) { System.UserInfo.getUserId(p0); }
  void m158() { System.UserInfo.getLanguage(); }
  void m159(Integer p0) { System.UserInfo.getLanguage(p0); }
  void m160() { System.UserInfo.getTimeZone(); }
  void m161(Integer p0) { System.UserInfo.getTimeZone(p0); }
  void m162() { System.UserInfo.getLocale(); }
  void m163(Integer p0) { System.UserInfo.getLocale(p0); }
  void m164() { System.UserInfo.getOrganizationId(); }
  void m165(Integer p0) { System.UserInfo.getOrganizationId(p0); }
  void m166(String p0) { System.UserInfo.isCurrentUserLicensed(p0); }
  void m167(String p0, Integer p1) { System.UserInfo.isCurrentUserLicensed(p0, p1); }
  void m168() { System.UserInfo.isCurrentUserLicensed(); }
  void m169(Long p0) { System.UserInfo.isCurrentUserLicensed(p0); }
  void m170() { System.UserInfo.getDefaultCurrency(); }
  void m171(Integer p0) { System.UserInfo.getDefaultCurrency(p0); }
  void m172() { System.UserInfo.isMultiCurrencyOrganization(); }
  void m173(Integer p0) { System.UserInfo.isMultiCurrencyOrganization(p0); }
  void m174() { System.UserInfo.getUserName(); }
  void m175(Integer p0) { System.UserInfo.getUserName(p0); }
  void m176() { System.UserInfo.getProfileId(); }
  void m177(Integer p0) { System.UserInfo.getProfileId(p0); }
  void m178() { System.UserInfo.getUserRoleId(); }
  void m179(Integer p0) { System.UserInfo.getUserRoleId(p0); }
  void m180() { System.UserInfo.getFirstName(); }
  void m181(Integer p0) { System.UserInfo.getFirstName(p0); }
  void m182() { System.UserInfo.getLastName(); }
  void m183(Integer p0) { System.UserInfo.getLastName(p0); }
  void m184() { System.UserInfo.getUserEmail(); }
  void m185(Integer p0) { System.UserInfo.getUserEmail(p0); }
  void m186() { System.UserInfo.getUiThemeDisplayed(); }
  void m187(Integer p0) { System.UserInfo.getUiThemeDisplayed(p0); }
  void m188() { System.UserInfo.getUiTheme(); }
  void m189(Integer p0) { System.UserInfo.getUiTheme(p0); }
  void m190() { System.UserInfo.getUserType(); }
  void m191(Integer p0) { System.UserInfo.getUserType(p0); }
  void m192() { System.UserInfo.getSessionId(); }
  void m193(Integer p0) { System.UserInfo.getSessionId(p0); }
  void m194() { System.UserInfo.getOrganizationName(); }
  void m195(Integer p0) { System.UserInfo.getOrganizationName(p0); }
  void m196() { System.UserInfo.getName(); }
  void m197(Integer p0) { System.UserInfo.getName(p0); }
  void m198(System.Version v) { v.major(); }
  void m199(System.Version v, Integer p0) { v.major(p0); }
}
// next class
public class Sb_Nb_Call_15C {
  void m0(System.Version v) { v.minor(); }
  void m1(System.Version v, Integer p0) { v.minor(p0); }
  void m2(System.Version v) { v.patch(); }
  void m3(System.Version v, Integer p0) { v.patch(p0); }
  void m4(System.Version v, Version p0) { v.compareTo(p0); }
  void m5(System.Version v, Version p0, Integer p1) { v.compareTo(p0, p1); }
  void m6(System.Version v) { v.compareTo(); }
  void m7(System.Version v, Long p0) { v.compareTo(p0); }
  void m8(System.Version v, System.Version p0, Integer p1) { v.compareTo(p0, p1); }
  void m9(System.Version v, Object p0) { v.equals(p0); }
  void m10(System.Version v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m11(System.Version v) { v.equals(); }
  void m12(System.Version v) { v.hashCode(); }
  void m13(System.Version v, Integer p0) { v.hashCode(p0); }
  void m14(System.Version v) { v.toString(); }
  void m15(System.Version v, Integer p0) { v.toString(p0); }
  void m16(VisualEditor.DataRow v) { v.getLabel(); }
  void m17(VisualEditor.DataRow v, Integer p0) { v.getLabel(p0); }
  void m18(VisualEditor.DataRow v) { v.getValue(); }
  void m19(VisualEditor.DataRow v, Integer p0) { v.getValue(p0); }
  void m20(VisualEditor.DataRow v) { v.isSelected(); }
  void m21(VisualEditor.DataRow v, Integer p0) { v.isSelected(p0); }
  void m22(VisualEditor.DynamicPickListRows v, VisualEditor.DataRow p0) { v.addRow(p0); }
  void m23(VisualEditor.DynamicPickListRows v, VisualEditor.DataRow p0, Integer p1) { v.addRow(p0, p1); }
  void m24(VisualEditor.DynamicPickListRows v) { v.addRow(); }
  void m25(VisualEditor.DynamicPickListRows v, Long p0) { v.addRow(p0); }
  void m26(VisualEditor.DynamicPickListRows v) { v.getDataRows(); }
  void m27(VisualEditor.DynamicPickListRows v, Integer p0) { v.getDataRows(p0); }
  void m28(VisualEditor.DynamicPickListRows v, Integer p0) { v.get(p0); }
  void m29(VisualEditor.DynamicPickListRows v, Integer p0, Integer p1) { v.get(p0, p1); }
  void m30(VisualEditor.DynamicPickListRows v) { v.get(); }
  void m31(VisualEditor.DynamicPickListRows v, Long p0) { v.get(p0); }
  void m32(VisualEditor.DynamicPickListRows v) { v.size(); }
  void m33(VisualEditor.DynamicPickListRows v, Integer p0) { v.size(p0); }
  void m34(VisualEditor.DynamicPickList v, Object p0) { v.getLabel(p0); }
  void m35(VisualEditor.DynamicPickList v, Object p0, Integer p1) { v.getLabel(p0, p1); }
  void m36(VisualEditor.DynamicPickList v) { v.getLabel(); }
  void m37(ApexPages.Action v) { v.getExpression(); }
  void m38(ApexPages.Action v, Integer p0) { v.getExpression(p0); }
  void m39(ApexPages.Action v) { v.invoke(); }
  void m40(ApexPages.Action v, Integer p0) { v.invoke(p0); }
  void m41(System.PageReference v) { v.toString(); }
  void m42(System.PageReference v, Integer p0) { v.toString(p0); }
  void m43(System.PageReference v) { v.getUrl(); }
  void m44(System.PageReference v, Integer p0) { v.getUrl(p0); }
  void m45(System.PageReference v) { v.getParameters(); }
  void m46(System.PageReference v, Integer p0) { v.getParameters(p0); }
  void m47(System.PageReference v) { v.getHeaders(); }
  void m48(System.PageReference v, Integer p0) { v.getHeaders(p0); }
  void m49(System.PageReference v) { v.getCookies(); }
  void m50(System.PageReference v, Integer p0) { v.getCookies(p0); }
  void m51(System.PageReference v, List<Cookie> p0) { v.setCookies(p0); }
  void m52(System.PageReference v, List<Cookie> p0, Integer p1) { v.setCookies(p0, p1); }
  void m53(System.PageReference v) { v.setCookies(); }
  void m54(System.PageReference v, Long p0) { v.setCookies(p0); }
  void m55(System.PageReference v, List<System.Cookie> p0, Integer p1) { v.setCookies(p0, p1); }
  void m56(System.PageReference v) { v.getRedirect(); }
  void m57(System.PageReference v, Integer p0) { v.getRedirect(p0); }
  void m58(System.PageReference v, Boolean p0) { v.setRedirect(p0); }
  void m59(System.PageReference v, Boolean p0, Integer p1) { v.setRedirect(p0, p1); }
  void m60(System.PageReference v) { v.setRedirect(); }
  void m61(System.PageReference v, Long p0) { v.setRedirect(p0); }
  void m62(PageReference p0) { Test.setCurrentPage(p0); }
  void m63(PageReference p0, Integer p1) { Test.setCurrentPage(p0, p1); }
  void m64() { Test.setCurrentPage(); }
  void m65(System.PageReference p0, Integer p1) { Test.setCurrentPage(p0, p1); }
  void m66(PageReference p0) { Test.setCurrentPageReference(p0); }
  void m67(PageReference p0, Integer p1) { Test.setCurrentPageReference(p0, p1); }
  void m68() { Test.setCurrentPageReference(); }
  void m69(System.PageReference p0, Integer p1) { Test.setCurrentPageReference(p0, p1); }
  void m70() { System.currentPageReference(); }
  void m71(Integer p0) { System.currentPageReference(p0); }
  void m72(ApexPages.Message v) { v.getDetail(); }
  void m73(ApexPages.Message v, Integer p0) { v.getDetail(p0); }
  void m74(ApexPages.Message v) { v.getComponentLabel(); }
  void m75(ApexPages.Message v, Integer p0) { v.getComponentLabel(p0); }
  void m76(ApexPages.Message v) { v.toString(); }
  void m77(ApexPages.Message v, Integer p0) { v.toString(p0); }
  void m78(ApexPages.Message v) { v.getSummary(); }
  void m79(ApexPages.Message v, Integer p0) { v.getSummary(p0); }
  void m80(ApexPages.Message v) { v.getSeverity(); }
  void m81(ApexPages.Message v, Integer p0) { v.getSeverity(p0); }
  void m82() { System.ApexPages.currentPage(); }
  void m83(Integer p0) { System.ApexPages.currentPage(p0); }
  void m84() { System.ApexPages.hasMessages(); }
  void m85(Integer p0) { System.ApexPages.hasMessages(p0); }
  void m86(ApexPages.Severity p0, Integer p1) { System.ApexPages.hasMessages(p0, p1); }
  void m87(Long p0) { System.ApexPages.hasMessages(p0); }
  void m88(ApexPages.Message p0) { System.ApexPages.addMessage(p0); }
  void m89(ApexPages.Message p0, Integer p1) { System.ApexPages.addMessage(p0, p1); }
  void m90() { System.ApexPages.addMessage(); }
  void m91(Long p0) { System.ApexPages.addMessage(p0); }
  void m92(Exception p0) { System.ApexPages.addMessages(p0); }
  void m93(Exception p0, Integer p1) { System.ApexPages.addMessages(p0, p1); }
  void m94() { System.ApexPages.addMessages(); }
  void m95(Long p0) { System.ApexPages.addMessages(p0); }
  void m96() { System.ApexPages.getMessages(); }
  void m97(Integer p0) { System.ApexPages.getMessages(p0); }
  void m98(Object p0, Object p1, Map<String,Object> p2, List<String> p3) { System.WebServiceCallout.invoke(p0, p1, p2, p3); }
  void m99(Object p0, Object p1, Map<String,Object> p2, List<String> p3, Integer p4) { System.WebServiceCallout.invoke(p0, p1, p2, p3, p4); }
  void m100(Object p0, Object p1, Map<String,Object> p2) { System.WebServiceCallout.invoke(p0, p1, p2); }
  void m101(Object p0, Object p1, Long p2, List<String> p3) { System.WebServiceCallout.invoke(p0, p1, p2, p3); }
  void m102(Object p0, Object p1, Double p2, List<String> p3) { System.WebServiceCallout.invoke(p0, p1, p2, p3); }
  void m103(Object p0, Object p1, Map<Object, Object> p2, List<Object> p3, Integer p4) { System.WebServiceCallout.invoke(p0, p1, p2, p3, p4); }
  void m104(Object p0, Object p1, Map<Object, Object> p2) { System.WebServiceCallout.invoke(p0, p1, p2); }
  void m105(System.XmlStreamReader v) { v.next(); }
  void m106(System.XmlStreamReader v, Integer p0) { v.next(p0); }
  void m107(System.XmlStreamReader v) { v.nextTag(); }
  void m108(System.XmlStreamReader v, Integer p0) { v.nextTag(p0); }
  void m109(System.XmlStreamReader v) { v.hasNext(); }
  void m110(System.XmlStreamReader v, Integer p0) { v.hasNext(p0); }
  void m111(System.XmlStreamReader v) { v.getEventType(); }
  void m112(System.XmlStreamReader v, Integer p0) { v.getEventType(p0); }
  void m113(System.XmlStreamReader v, Boolean p0) { v.setCoalescing(p0); }
  void m114(System.XmlStreamReader v, Boolean p0, Integer p1) { v.setCoalescing(p0, p1); }
  void m115(System.XmlStreamReader v) { v.setCoalescing(); }
  void m116(System.XmlStreamReader v, Long p0) { v.setCoalescing(p0); }
  void m117(System.XmlStreamReader v, Boolean p0) { v.setNamespaceAware(p0); }
  void m118(System.XmlStreamReader v, Boolean p0, Integer p1) { v.setNamespaceAware(p0, p1); }
  void m119(System.XmlStreamReader v) { v.setNamespaceAware(); }
  void m120(System.XmlStreamReader v, Long p0) { v.setNamespaceAware(p0); }
  void m121(System.XmlStreamReader v) { v.getVersion(); }
  void m122(System.XmlStreamReader v, Integer p0) { v.getVersion(p0); }
  void m123(System.XmlStreamReader v) { v.getLocation(); }
  void m124(System.XmlStreamReader v, Integer p0) { v.getLocation(p0); }
  void m125(System.XmlStreamReader v) { v.toString(); }
  void m126(System.XmlStreamReader v, Integer p0) { v.toString(p0); }
  void m127(System.XmlStreamReader v) { v.getLocalName(); }
  void m128(System.XmlStreamReader v, Integer p0) { v.getLocalName(p0); }
  void m129(System.XmlStreamReader v) { v.getPrefix(); }
  void m130(System.XmlStreamReader v, Integer p0) { v.getPrefix(p0); }
  void m131(System.XmlStreamReader v) { v.getNamespace(); }
  void m132(System.XmlStreamReader v, Integer p0) { v.getNamespace(p0); }
  void m133(System.XmlStreamReader v) { v.getText(); }
  void m134(System.XmlStreamReader v, Integer p0) { v.getText(p0); }
  void m135(System.XmlStreamReader v) { v.hasName(); }
  void m136(System.XmlStreamReader v, Integer p0) { v.hasName(p0); }
  void m137(System.XmlStreamReader v) { v.hasText(); }
  void m138(System.XmlStreamReader v, Integer p0) { v.hasText(p0); }
  void m139(System.XmlStreamReader v) { v.isStartElement(); }
  void m140(System.XmlStreamReader v, Integer p0) { v.isStartElement(p0); }
  void m141(System.XmlStreamReader v) { v.isEndElement(); }
  void m142(System.XmlStreamReader v, Integer p0) { v.isEndElement(p0); }
  void m143(System.XmlStreamReader v) { v.isCharacters(); }
  void m144(System.XmlStreamReader v, Integer p0) { v.isCharacters(p0); }
  void m145(System.XmlStreamReader v) { v.isWhiteSpace(); }
  void m146(System.XmlStreamReader v, Integer p0) { v.isWhiteSpace(p0); }
  void m147(System.XmlStreamReader v) { v.getPITarget(); }
  void m148(System.XmlStreamReader v, Integer p0) { v.getPITarget(p0); }
  void m149(System.XmlStreamReader v) { v.getPIData(); }
  void m150(System.XmlStreamReader v, Integer p0) { v.getPIData(p0); }
  void m151(System.XmlStreamReader v) { v.getAttributeCount(); }
  void m152(System.XmlStreamReader v, Integer p0) { v.getAttributeCount(p0); }
  void m153(System.XmlStreamReader v, Integer p0) { v.getAttributeLocalName(p0); }
  void m154(System.XmlStreamReader v, Integer p0, Integer p1) { v.getAttributeLocalName(p0, p1); }
  void m155(System.XmlStreamReader v) { v.getAttributeLocalName(); }
  void m156(System.XmlStreamReader v, Long p0) { v.getAttributeLocalName(p0); }
  void m157(System.XmlStreamReader v, Integer p0) { v.getAttributeNamespace(p0); }
  void m158(System.XmlStreamReader v, Integer p0, Integer p1) { v.getAttributeNamespace(p0, p1); }
  void m159(System.XmlStreamReader v) { v.getAttributeNamespace(); }
  void m160(System.XmlStreamReader v, Long p0) { v.getAttributeNamespace(p0); }
  void m161(System.XmlStreamReader v, Integer p0) { v.getAttributePrefix(p0); }
  void m162(System.XmlStreamReader v, Integer p0, Integer p1) { v.getAttributePrefix(p0, p1); }
  void m163(System.XmlStreamReader v) { v.getAttributePrefix(); }
  void m164(System.XmlStreamReader v, Long p0) { v.getAttributePrefix(p0); }
  void m165(System.XmlStreamReader v, Integer p0) { v.getAttributeType(p0); }
  void m166(System.XmlStreamReader v, Integer p0, Integer p1) { v.getAttributeType(p0, p1); }
  void m167(System.XmlStreamReader v) { v.getAttributeType(); }
  void m168(System.XmlStreamReader v, Long p0) { v.getAttributeType(p0); }
  void m169(System.XmlStreamReader v, Integer p0) { v.getAttributeValueAt(p0); }
  void m170(System.XmlStreamReader v, Integer p0, Integer p1) { v.getAttributeValueAt(p0, p1); }
  void m171(System.XmlStreamReader v) { v.getAttributeValueAt(); }
  void m172(System.XmlStreamReader v, Long p0) { v.getAttributeValueAt(p0); }
  void m173(System.XmlStreamReader v, String p0, String p1) { v.getAttributeValue(p0, p1); }
  void m174(System.XmlStreamReader v, String p0, String p1, Integer p2) { v.getAttributeValue(p0, p1, p2); }
  void m175(System.XmlStreamReader v, String p0) { v.getAttributeValue(p0); }
  void m176(System.XmlStreamReader v, Long p0, String p1) { v.getAttributeValue(p0, p1); }
  void m177(System.XmlStreamReader v, Double p0, String p1) { v.getAttributeValue(p0, p1); }
  void m178(System.XmlStreamReader v) { v.getNamespaceCount(); }
  void m179(System.XmlStreamReader v, Integer p0) { v.getNamespaceCount(p0); }
  void m180(System.XmlStreamReader v, Integer p0) { v.getNamespacePrefix(p0); }
  void m181(System.XmlStreamReader v, Integer p0, Integer p1) { v.getNamespacePrefix(p0, p1); }
  void m182(System.XmlStreamReader v) { v.getNamespacePrefix(); }
  void m183(System.XmlStreamReader v, Long p0) { v.getNamespacePrefix(p0); }
  void m184(System.XmlStreamReader v, Integer p0) { v.getNamespaceURIAt(p0); }
  void m185(System.XmlStreamReader v, Integer p0, Integer p1) { v.getNamespaceURIAt(p0, p1); }
  void m186(System.XmlStreamReader v) { v.getNamespaceURIAt(); }
  void m187(System.XmlStreamReader v, Long p0) { v.getNamespaceURIAt(p0); }
  void m188(System.XmlStreamReader v, String p0) { v.getNamespaceURI(p0); }
  void m189(System.XmlStreamReader v, String p0, Integer p1) { v.getNamespaceURI(p0, p1); }
  void m190(System.XmlStreamReader v) { v.getNamespaceURI(); }
  void m191(System.XmlStreamReader v, Long p0) { v.getNamespaceURI(p0); }
  void m192(System.XmlStreamWriter v, String p0, String p1) { v.writeStartDocument(p0, p1); }
  void m193(System.XmlStreamWriter v, String p0, String p1, Integer p2) { v.writeStartDocument(p0, p1, p2); }
  void m194(System.XmlStreamWriter v, String p0) { v.writeStartDocument(p0); }
  void m195(System.XmlStreamWriter v, Long p0, String p1) { v.writeStartDocument(p0, p1); }
  void m196(System.XmlStreamWriter v, Double p0, String p1) { v.writeStartDocument(p0, p1); }
  void m197(System.XmlStreamWriter v, String p0, String p1, String p2) { v.writeStartElement(p0, p1, p2); }
  void m198(System.XmlStreamWriter v, String p0, String p1, String p2, Integer p3) { v.writeStartElement(p0, p1, p2, p3); }
  void m199(System.XmlStreamWriter v, String p0, String p1) { v.writeStartElement(p0, p1); }
}
// next class
public class Sb_Nb_Call_16C {
  void m0(System.XmlStreamWriter v, Long p0, String p1, String p2) { v.writeStartElement(p0, p1, p2); }
  void m1(System.XmlStreamWriter v, Double p0, String p1, String p2) { v.writeStartElement(p0, p1, p2); }
  void m2(System.XmlStreamWriter v, String p0, String p1, String p2) { v.writeEmptyElement(p0, p1, p2); }
  void m3(System.XmlStreamWriter v, String p0, String p1, String p2, Integer p3) { v.writeEmptyElement(p0, p1, p2, p3); }
  void m4(System.XmlStreamWriter v, String p0, String p1) { v.writeEmptyElement(p0, p1); }
  void m5(System.XmlStreamWriter v, Long p0, String p1, String p2) { v.writeEmptyElement(p0, p1, p2); }
  void m6(System.XmlStreamWriter v, Double p0, String p1, String p2) { v.writeEmptyElement(p0, p1, p2); }
  void m7(System.XmlStreamWriter v, String p0) { v.writedefaultNamespace(p0); }
  void m8(System.XmlStreamWriter v, String p0, Integer p1) { v.writedefaultNamespace(p0, p1); }
  void m9(System.XmlStreamWriter v) { v.writedefaultNamespace(); }
  void m10(System.XmlStreamWriter v, Long p0) { v.writedefaultNamespace(p0); }
  void m11(System.XmlStreamWriter v, String p0, String p1) { v.writeNamespace(p0, p1); }
  void m12(System.XmlStreamWriter v, String p0, String p1, Integer p2) { v.writeNamespace(p0, p1, p2); }
  void m13(System.XmlStreamWriter v, String p0) { v.writeNamespace(p0); }
  void m14(System.XmlStreamWriter v, Long p0, String p1) { v.writeNamespace(p0, p1); }
  void m15(System.XmlStreamWriter v, Double p0, String p1) { v.writeNamespace(p0, p1); }
  void m16(System.XmlStreamWriter v, String p0, String p1, String p2, String p3) { v.writeAttribute(p0, p1, p2, p3); }
  void m17(System.XmlStreamWriter v, String p0, String p1, String p2, String p3, Integer p4) { v.writeAttribute(p0, p1, p2, p3, p4); }
  void m18(System.XmlStreamWriter v, String p0, String p1, String p2) { v.writeAttribute(p0, p1, p2); }
  void m19(System.XmlStreamWriter v, Long p0, String p1, String p2, String p3) { v.writeAttribute(p0, p1, p2, p3); }
  void m20(System.XmlStreamWriter v, Double p0, String p1, String p2, String p3) { v.writeAttribute(p0, p1, p2, p3); }
  void m21(System.XmlStreamWriter v, String p0) { v.writeCharacters(p0); }
  void m22(System.XmlStreamWriter v, String p0, Integer p1) { v.writeCharacters(p0, p1); }
  void m23(System.XmlStreamWriter v) { v.writeCharacters(); }
  void m24(System.XmlStreamWriter v, Long p0) { v.writeCharacters(p0); }
  void m25(System.XmlStreamWriter v, String p0) { v.writeComment(p0); }
  void m26(System.XmlStreamWriter v, String p0, Integer p1) { v.writeComment(p0, p1); }
  void m27(System.XmlStreamWriter v) { v.writeComment(); }
  void m28(System.XmlStreamWriter v, Long p0) { v.writeComment(p0); }
  void m29(System.XmlStreamWriter v, String p0) { v.writeCData(p0); }
  void m30(System.XmlStreamWriter v, String p0, Integer p1) { v.writeCData(p0, p1); }
  void m31(System.XmlStreamWriter v) { v.writeCData(); }
  void m32(System.XmlStreamWriter v, Long p0) { v.writeCData(p0); }
  void m33(System.XmlStreamWriter v) { v.writeEndElement(); }
  void m34(System.XmlStreamWriter v, Integer p0) { v.writeEndElement(p0); }
  void m35(System.XmlStreamWriter v) { v.writeEndDocument(); }
  void m36(System.XmlStreamWriter v, Integer p0) { v.writeEndDocument(p0); }
  void m37(System.XmlStreamWriter v) { v.getXmlString(); }
  void m38(System.XmlStreamWriter v, Integer p0) { v.getXmlString(p0); }
  void m39(System.XmlStreamWriter v) { v.close(); }
  void m40(System.XmlStreamWriter v, Integer p0) { v.close(p0); }
  void m41(Double p0, Double p1) { System.Location.newInstance(p0, p1); }
  void m42(Double p0, Double p1, Integer p2) { System.Location.newInstance(p0, p1, p2); }
  void m43(Double p0) { System.Location.newInstance(p0); }
  void m44(Time p0, Double p1) { System.Location.newInstance(p0, p1); }
  void m45(SObject p0, Double p1) { System.Location.newInstance(p0, p1); }
  void m46(Decimal p0, Decimal p1, Integer p2) { System.Location.newInstance(p0, p1, p2); }
  void m47(Decimal p0) { System.Location.newInstance(p0); }
  void m48(System.Location p0, System.Location p1, String p2) { System.Location.getDistance(p0, p1, p2); }
  void m49(System.Location p0, System.Location p1, String p2, Integer p3) { System.Location.getDistance(p0, p1, p2, p3); }
  void m50(Long p0, System.Location p1, String p2) { System.Location.getDistance(p0, p1, p2); }
  void m51(Double p0, System.Location p1, String p2) { System.Location.getDistance(p0, p1, p2); }
  void m52(System.Location v, Object p0) { v.equals(p0); }
  void m53(System.Location v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m54(System.Location v) { v.equals(); }
  void m55(System.Location v) { v.hashCode(); }
  void m56(System.Location v, Integer p0) { v.hashCode(p0); }
  void m57(System.Location v, System.Location p0, String p1) { v.getDistance(p0, p1); }
  void m58(System.Location v, System.Location p0, String p1, Integer p2) { v.getDistance(p0, p1, p2); }
  void m59(System.Location v, System.Location p0) { v.getDistance(p0); }
  void m60(System.Location v, Long p0, String p1) { v.getDistance(p0, p1); }
  void m61(System.Location v, Double p0, String p1) { v.getDistance(p0, p1); }
  void m62(System.Location v) { v.getLatitude(); }
  void m63(System.Location v, Integer p0) { v.getLatitude(p0); }
  void m64(System.Location v) { v.getLongitude(); }
  void m65(System.Location v, Integer p0) { v.getLongitude(p0); }
  void m66(System.Location v) { v.toString(); }
  void m67(System.Location v, Integer p0) { v.toString(p0); }
  void m68(System.Address v) { v.getStreet(); }
  void m69(System.Address v, Integer p0) { v.getStreet(p0); }
  void m70(System.Address v) { v.getCity(); }
  void m71(System.Address v, Integer p0) { v.getCity(p0); }
  void m72(System.Address v) { v.getState(); }
  void m73(System.Address v, Integer p0) { v.getState(p0); }
  void m74(System.Address v) { v.getStateCode(); }
  void m75(System.Address v, Integer p0) { v.getStateCode(p0); }
  void m76(System.Address v) { v.getPostalCode(); }
  void m77(System.Address v, Integer p0) { v.getPostalCode(p0); }
  void m78(System.Address v) { v.getCountry(); }
  void m79(System.Address v, Integer p0) { v.getCountry(p0); }
  void m80(System.Address v) { v.getCountryCode(); }
  void m81(System.Address v, Integer p0) { v.getCountryCode(p0); }
  void m82(System.Address v) { v.getGeocodeAccuracy(); }
  void m83(System.Address v, Integer p0) { v.getGeocodeAccuracy(p0); }
  void m84(System.Address v) { v.toString(); }
  void m85(System.Address v, Integer p0) { v.toString(p0); }
  void m86(List<String> v) { v.size(); }
  void m87(List<String> v, Integer p0) { v.size(p0); }
  void m88(List<String> v) { v.isEmpty(); }
  void m89(List<String> v, Integer p0) { v.isEmpty(p0); }
  void m90(List<String> v) { v.clone(); }
  void m91(List<String> v, Integer p0) { v.clone(p0); }
  void m92(List<String> v, Integer p0) { v.deepClone(p0); }
  void m93(List<String> v, Boolean p0, Integer p1) { v.deepClone(p0, p1); }
  void m94(List<String> v, Long p0) { v.deepClone(p0); }
  void m95(List<String> v, Boolean p0, Boolean p1, Integer p2) { v.deepClone(p0, p1, p2); }
  void m96(List<String> v, Long p0, Boolean p1) { v.deepClone(p0, p1); }
  void m97(List<String> v, Boolean p0, Boolean p1, Boolean p2, Integer p3) { v.deepClone(p0, p1, p2, p3); }
  void m98(List<String> v, Long p0, Boolean p1, Boolean p2) { v.deepClone(p0, p1, p2); }
  void m99(List<String> v, String p0) { v.add(p0); }
  void m100(List<String> v, String p0, Integer p1) { v.add(p0, p1); }
  void m101(List<String> v) { v.add(); }
  void m102(List<String> v, Long p0) { v.add(p0); }
  void m103(List<String> v, Integer p0, String p1) { v.add(p0, p1); }
  void m104(List<String> v, Integer p0, String p1, Integer p2) { v.add(p0, p1, p2); }
  void m105(List<String> v, Long p0, String p1) { v.add(p0, p1); }
  void m106(List<String> v, List<String> p0) { v.addAll(p0); }
  void m107(List<String> v, List<String> p0, Integer p1) { v.addAll(p0, p1); }
  void m108(List<String> v) { v.addAll(); }
  void m109(List<String> v) { v.addAll(null); }
  void m110(List<String> v, Long p0) { v.addAll(p0); }
  void m111(List<String> v, Set<String> p0, Integer p1) { v.addAll(p0, p1); }
  void m112(List<String> v, Integer p0) { v.get(p0); }
  void m113(List<String> v, Integer p0, Integer p1) { v.get(p0, p1); }
  void m114(List<String> v) { v.get(); }
  void m115(List<String> v, Long p0) { v.get(p0); }
  void m116(List<String> v, Integer p0, String p1) { v.set(p0, p1); }
  void m117(List<String> v, Integer p0, String p1, Integer p2) { v.set(p0, p1, p2); }
  void m118(List<String> v, Integer p0) { v.set(p0); }
  void m119(List<String> v, Long p0, String p1) { v.set(p0, p1); }
  void m120(List<String> v, Double p0, String p1) { v.set(p0, p1); }
  void m121(List<String> v, String p0) { v.contains(p0); }
  void m122(List<String> v, String p0, Integer p1) { v.contains(p0, p1); }
  void m123(List<String> v) { v.contains(); }
  void m124(List<String> v, Long p0) { v.contains(p0); }
  void m125(List<String> v, String p0) { v.indexOf(p0); }
  void m126(List<String> v, String p0, Integer p1) { v.indexOf(p0, p1); }
  void m127(List<String> v) { v.indexOf(); }
  void m128(List<String> v, Long p0) { v.indexOf(p0); }
  void m129(List<String> v, Integer p0) { v.remove(p0); }
  void m130(List<String> v, Integer p0, Integer p1) { v.remove(p0, p1); }
  void m131(List<String> v) { v.remove(); }
  void m132(List<String> v, Long p0) { v.remove(p0); }
  void m133(List<String> v) { v.clear(); }
  void m134(List<String> v, Integer p0) { v.clear(p0); }
  void m135(List<String> v) { v.iterator(); }
  void m136(List<String> v, Integer p0) { v.iterator(p0); }
  void m137(List<String> v, Comparator<String> p0) { v.sort(p0); }
  void m138(List<String> v, Comparator<String> p0, Integer p1) { v.sort(p0, p1); }
  void m139(List<String> v, Long p0) { v.sort(p0); }
  void m140(List<String> v, Double p0) { v.sort(p0); }
  void m141(List<String> v, Object p0) { v.equals(p0); }
  void m142(List<String> v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m143(List<String> v) { v.equals(); }
  void m144(List<String> v) { v.hashCode(); }
  void m145(List<String> v, Integer p0) { v.hashCode(p0); }
  void m146(List<String> v) { v.toString(); }
  void m147(List<String> v, Integer p0) { v.toString(p0); }
  void m148(Set<String> v) { v.size(); }
  void m149(Set<String> v, Integer p0) { v.size(p0); }
  void m150(Set<String> v) { v.isEmpty(); }
  void m151(Set<String> v, Integer p0) { v.isEmpty(p0); }
  void m152(Set<String> v, String p0) { v.add(p0); }
  void m153(Set<String> v, String p0, Integer p1) { v.add(p0, p1); }
  void m154(Set<String> v) { v.add(); }
  void m155(Set<String> v, Long p0) { v.add(p0); }
  void m156(Set<String> v, List<String> p0) { v.addAll(p0); }
  void m157(Set<String> v, List<String> p0, Integer p1) { v.addAll(p0, p1); }
  void m158(Set<String> v) { v.addAll(); }
  void m159(Set<String> v) { v.addAll(null); }
  void m160(Set<String> v, Long p0) { v.addAll(p0); }
  void m161(Set<String> v, List<Id> p0) { v.addAll(p0); }
  void m162(Set<String> v, Set<String> p0, Integer p1) { v.addAll(p0, p1); }
  void m163(Set<String> v, String p0) { v.contains(p0); }
  void m164(Set<String> v, String p0, Integer p1) { v.contains(p0, p1); }
  void m165(Set<String> v) { v.contains(); }
  void m166(Set<String> v, Long p0) { v.contains(p0); }
  void m167(Set<String> v, List<String> p0) { v.retainAll(p0); }
  void m168(Set<String> v, List<String> p0, Integer p1) { v.retainAll(p0, p1); }
  void m169(Set<String> v) { v.retainAll(); }
  void m170(Set<String> v) { v.retainAll(null); }
  void m171(Set<String> v, Long p0) { v.retainAll(p0); }
  void m172(Set<String> v, List<Id> p0) { v.retainAll(p0); }
  void m173(Set<String> v, Set<String> p0, Integer p1) { v.retainAll(p0, p1); }
  void m174(Set<String> v, List<String> p0) { v.removeAll(p0); }
  void m175(Set<String> v, List<String> p0, Integer p1) { v.removeAll(p0, p1); }
  void m176(Set<String> v) { v.removeAll(); }
  void m177(Set<String> v) { v.removeAll(null); }
  void m178(Set<String> v, Long p0) { v.removeAll(p0); }
  void m179(Set<String> v, List<Id> p0) { v.removeAll(p0); }
  void m180(Set<String> v, Set<String> p0, Integer p1) { v.removeAll(p0, p1); }
  void m181(Set<String> v, List<String> p0) { v.containsAll(p0); }
  void m182(Set<String> v, List<String> p0, Integer p1) { v.containsAll(p0, p1); }
  void m183(Set<String> v) { v.containsAll(); }
  void m184(Set<String> v) { v.containsAll(null); }
  void m185(Set<String> v, Long p0) { v.containsAll(p0); }
  void m186(Set<String> v, List<Id> p0) { v.containsAll(p0); }
  void m187(Set<String> v, Set<String> p0, Integer p1) { v.containsAll(p0, p1); }
  void m188(Set<String> v) { v.clone(); }
  void m189(Set<String> v, Integer p0) { v.clone(p0); }
  void m190(Set<String> v, String p0) { v.remove(p0); }
  void m191(Set<String> v, String p0, Integer p1) { v.remove(p0, p1); }
  void m192(Set<String> v) { v.remove(); }
  void m193(Set<String> v, Long p0) { v.remove(p0); }
  void m194(Set<String> v) { v.clear(); }
  void m195(Set<String> v, Integer p0) { v.clear(p0); }
  void m196(Set<String> v) { v.iterator(); }
  void m197(Set<String> v, Integer p0) { v.iterator(p0); }
  void m198(Set<String> v, Object p0) { v.equals(p0); }
  void m199(Set<String> v, Object p0, Integer p1) { v.equals(p0, p1); }
}
// next class
public class Sb_Nb_Call_17C {
  void m0(Set<String> v) { v.equals(); }
  void m1(Set<String> v) { v.hashCode(); }
  void m2(Set<String> v, Integer p0) { v.hashCode(p0); }
  void m3(Set<String> v) { v.toString(); }
  void m4(Set<String> v, Integer p0) { v.toString(p0); }
  void m5(Map<String, String> v) { v.size(); }
  void m6(Map<String, String> v, Integer p0) { v.size(p0); }
  void m7(Map<String, String> v) { v.isEmpty(); }
  void m8(Map<String, String> v, Integer p0) { v.isEmpty(p0); }
  void m9(Map<String, String> v, Integer p0) { v.deepClone(p0); }
  void m10(Map<String, String> v, String p0, String p1) { v.put(p0, p1); }
  void m11(Map<String, String> v, String p0, String p1, Integer p2) { v.put(p0, p1, p2); }
  void m12(Map<String, String> v, String p0) { v.put(p0); }
  void m13(Map<String, String> v, Long p0, String p1) { v.put(p0, p1); }
  void m14(Map<String, String> v, Double p0, String p1) { v.put(p0, p1); }
  void m15(Map<String, String> v, Map<String,String> p0) { v.putAll(p0); }
  void m16(Map<String, String> v, Map<String,String> p0, Integer p1) { v.putAll(p0, p1); }
  void m17(Map<String, String> v) { v.putAll(); }
  void m18(Map<String, String> v) { v.putAll(null); }
  void m19(Map<String, String> v, Long p0) { v.putAll(p0); }
  void m20(Map<String, String> v, List<Account> p0) { v.putAll(p0); }
  void m21(Map<String, String> v, List<SObject> p0) { v.putAll(p0); }
  void m22(Map<String, String> v, List<String> p0, Integer p1) { v.putAll(p0, p1); }
  void m23(Map<String, String> v) { v.clone(); }
  void m24(Map<String, String> v, Integer p0) { v.clone(p0); }
  void m25(Map<String, String> v, String p0) { v.get(p0); }
  void m26(Map<String, String> v, String p0, Integer p1) { v.get(p0, p1); }
  void m27(Map<String, String> v) { v.get(); }
  void m28(Map<String, String> v, Long p0) { v.get(p0); }
  void m29(Map<String, String> v, String p0) { v.containsKey(p0); }
  void m30(Map<String, String> v, String p0, Integer p1) { v.containsKey(p0, p1); }
  void m31(Map<String, String> v) { v.containsKey(); }
  void m32(Map<String, String> v, Long p0) { v.containsKey(p0); }
  void m33(Map<String, String> v, String p0) { v.remove(p0); }
  void m34(Map<String, String> v, String p0, Integer p1) { v.remove(p0, p1); }
  void m35(Map<String, String> v) { v.remove(); }
  void m36(Map<String, String> v, Long p0) { v.remove(p0); }
  void m37(Map<String, String> v) { v.clear(); }
  void m38(Map<String, String> v, Integer p0) { v.clear(p0); }
  void m39(Map<String, String> v) { v.keySet(); }
  void m40(Map<String, String> v, Integer p0) { v.keySet(p0); }
  void m41(Map<String, String> v) { v.values(); }
  void m42(Map<String, String> v, Integer p0) { v.values(p0); }
  void m43(Map<String, String> v, Object p0) { v.equals(p0); }
  void m44(Map<String, String> v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m45(Map<String, String> v) { v.equals(); }
  void m46(Map<String, String> v) { v.hashCode(); }
  void m47(Map<String, String> v, Integer p0) { v.hashCode(p0); }
  void m48(Map<String, String> v) { v.toString(); }
  void m49(Map<String, String> v, Integer p0) { v.toString(p0); }
  void m50(System.Iterator<String> v) { v.hasNext(); }
  void m51(System.Iterator<String> v, Integer p0) { v.hasNext(p0); }
  void m52(System.Iterator<String> v) { v.next(); }
  void m53(System.Iterator<String> v, Integer p0) { v.next(p0); }
  void m54(String p0) { Integer.valueOf(p0); }
  void m55(String p0, Integer p1) { Integer.valueOf(p0, p1); }
  void m56() { Integer.valueOf(); }
  void m57(Object p0, Integer p1) { Integer.valueOf(p0, p1); }
  void m58(Integer v, Object p0) { v.equals(p0); }
  void m59(Integer v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m60(Integer v) { v.equals(); }
  void m61(Integer v) { v.hashCode(); }
  void m62(Integer v, Integer p0) { v.hashCode(p0); }
  void m63(Integer v, Integer p0) { v.intValue(p0); }
  void m64(String p0) { Long.valueOf(p0); }
  void m65(String p0, Integer p1) { Long.valueOf(p0, p1); }
  void m66() { Long.valueOf(); }
  void m67(Long p0) { Long.valueOf(p0); }
  void m68(Long v, Object p0) { v.equals(p0); }
  void m69(Long v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m70(Long v) { v.equals(); }
  void m71(Long v) { v.hashCode(); }
  void m72(Long v, Integer p0) { v.hashCode(p0); }
  void m73(Long v) { v.intValue(); }
  void m74(String p0) { Double.valueOf(p0); }
  void m75(String p0, Integer p1) { Double.valueOf(p0, p1); }
  void m76() { Double.valueOf(); }
  void m77(Object p0, Integer p1) { Double.valueOf(p0, p1); }
  void m78(Double v, Object p0) { v.equals(p0); }
  void m79(Double v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m80(Double v) { v.equals(); }
  void m81(Double v) { v.hashCode(); }
  void m82(Double v, Integer p0) { v.hashCode(p0); }
  void m83(Double v) { v.intValue(); }
  void m84(Double v) { v.longValue(); }
  void m85(String p0) { Decimal.valueOf(p0); }
  void m86(String p0, Integer p1) { Decimal.valueOf(p0, p1); }
  void m87() { Decimal.valueOf(); }
  void m88() { Decimal.valueOf(null); }
  void m89(Time p0) { Decimal.valueOf(p0); }
  void m90(Double p0, Integer p1) { Decimal.valueOf(p0, p1); }
  void m91(Decimal v, Object p0) { v.equals(p0); }
  void m92(Decimal v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m93(Decimal v) { v.equals(); }
  void m94(Decimal v) { v.hashCode(); }
  void m95(Decimal v, Integer p0) { v.hashCode(p0); }
  void m96(Decimal v, Integer p0) { v.setScale(p0); }
  void m97(Decimal v, Integer p0, Integer p1) { v.setScale(p0, p1); }
  void m98(Decimal v) { v.setScale(); }
  void m99(Decimal v, Long p0) { v.setScale(p0); }
  void m100(Decimal v, Integer p0, System.RoundingMode p1) { v.setScale(p0, p1); }
  void m101(Decimal v, Integer p0, System.RoundingMode p1, Integer p2) { v.setScale(p0, p1, p2); }
  void m102(Decimal v, Long p0, System.RoundingMode p1) { v.setScale(p0, p1); }
  void m103(Decimal v) { v.round(); }
  void m104(Decimal v, Integer p0) { v.round(p0); }
  void m105(Decimal v, System.RoundingMode p0, Integer p1) { v.round(p0, p1); }
  void m106(Decimal v, Long p0) { v.round(p0); }
  void m107(Decimal v) { v.intValue(); }
  void m108(Decimal v, Integer p0) { v.intValue(p0); }
  void m109(Decimal v) { v.longValue(); }
  void m110(Decimal v, Integer p0) { v.longValue(p0); }
  void m111(Decimal v) { v.doubleValue(); }
  void m112(Decimal v, Integer p0) { v.doubleValue(p0); }
  void m113(Decimal v) { v.scale(); }
  void m114(Decimal v, Integer p0) { v.scale(p0); }
  void m115(Decimal v) { v.precision(); }
  void m116(Decimal v, Integer p0) { v.precision(p0); }
  void m117(Decimal v) { v.stripTrailingZeros(); }
  void m118(Decimal v, Integer p0) { v.stripTrailingZeros(p0); }
  void m119(Decimal v, Decimal p0, Integer p1) { v.divide(p0, p1); }
  void m120(Decimal v, Decimal p0, Integer p1, Integer p2) { v.divide(p0, p1, p2); }
  void m121(Decimal v, Time p0, Integer p1) { v.divide(p0, p1); }
  void m122(Decimal v, SObject p0, Integer p1) { v.divide(p0, p1); }
  void m123(Decimal v, Decimal p0, Integer p1, System.RoundingMode p2, Integer p3) { v.divide(p0, p1, p2, p3); }
  void m124(Decimal v, Time p0, Integer p1, System.RoundingMode p2) { v.divide(p0, p1, p2); }
  void m125(Decimal v, SObject p0, Integer p1, System.RoundingMode p2) { v.divide(p0, p1, p2); }
  void m126(Decimal v) { v.toPlainString(); }
  void m127(Decimal v, Integer p0) { v.toPlainString(p0); }
  void m128(Decimal v, Integer p0) { v.pow(p0); }
  void m129(Decimal v, Integer p0, Integer p1) { v.pow(p0, p1); }
  void m130(Decimal v) { v.pow(); }
  void m131(Decimal v, Long p0) { v.pow(p0); }
  void m132(Decimal v) { v.abs(); }
  void m133(Decimal v, Integer p0) { v.abs(p0); }
  void m134(String p0) { Boolean.valueOf(p0); }
  void m135(String p0, Integer p1) { Boolean.valueOf(p0, p1); }
  void m136() { Boolean.valueOf(); }
  void m137(Object p0, Integer p1) { Boolean.valueOf(p0, p1); }
  void m138(Boolean v, Object p0) { v.equals(p0); }
  void m139(Boolean v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m140(Boolean v) { v.equals(); }
  void m141(Boolean v) { v.hashCode(); }
  void m142(Boolean v, Integer p0) { v.hashCode(p0); }
  void m143(Double p0) { System.Math.acos(p0); }
  void m144(Double p0, Integer p1) { System.Math.acos(p0, p1); }
  void m145() { System.Math.acos(); }
  void m146() { System.Math.acos(null); }
  void m147(Time p0) { System.Math.acos(p0); }
  void m148(Decimal p0, Integer p1) { System.Math.acos(p0, p1); }
  void m149(Double p0) { System.Math.asin(p0); }
  void m150(Double p0, Integer p1) { System.Math.asin(p0, p1); }
  void m151() { System.Math.asin(); }
  void m152() { System.Math.asin(null); }
  void m153(Time p0) { System.Math.asin(p0); }
  void m154(Decimal p0, Integer p1) { System.Math.asin(p0, p1); }
  void m155(Double p0) { System.Math.atan(p0); }
  void m156(Double p0, Integer p1) { System.Math.atan(p0, p1); }
  void m157() { System.Math.atan(); }
  void m158() { System.Math.atan(null); }
  void m159(Time p0) { System.Math.atan(p0); }
  void m160(Decimal p0, Integer p1) { System.Math.atan(p0, p1); }
  void m161(Double p0, Double p1) { System.Math.atan2(p0, p1); }
  void m162(Double p0, Double p1, Integer p2) { System.Math.atan2(p0, p1, p2); }
  void m163(Double p0) { System.Math.atan2(p0); }
  void m164(Time p0, Double p1) { System.Math.atan2(p0, p1); }
  void m165(SObject p0, Double p1) { System.Math.atan2(p0, p1); }
  void m166(Decimal p0, Decimal p1, Integer p2) { System.Math.atan2(p0, p1, p2); }
  void m167(Decimal p0) { System.Math.atan2(p0); }
  void m168(Double p0) { System.Math.cbrt(p0); }
  void m169(Double p0, Integer p1) { System.Math.cbrt(p0, p1); }
  void m170() { System.Math.cbrt(); }
  void m171() { System.Math.cbrt(null); }
  void m172(Time p0) { System.Math.cbrt(p0); }
  void m173(Decimal p0, Integer p1) { System.Math.cbrt(p0, p1); }
  void m174(Double p0) { System.Math.cos(p0); }
  void m175(Double p0, Integer p1) { System.Math.cos(p0, p1); }
  void m176() { System.Math.cos(); }
  void m177() { System.Math.cos(null); }
  void m178(Time p0) { System.Math.cos(p0); }
  void m179(Decimal p0, Integer p1) { System.Math.cos(p0, p1); }
  void m180(Double p0) { System.Math.cosh(p0); }
  void m181(Double p0, Integer p1) { System.Math.cosh(p0, p1); }
  void m182() { System.Math.cosh(); }
  void m183() { System.Math.cosh(null); }
  void m184(Time p0) { System.Math.cosh(p0); }
  void m185(Decimal p0, Integer p1) { System.Math.cosh(p0, p1); }
  void m186(Double p0) { System.Math.exp(p0); }
  void m187(Double p0, Integer p1) { System.Math.exp(p0, p1); }
  void m188() { System.Math.exp(); }
  void m189() { System.Math.exp(null); }
  void m190(Time p0) { System.Math.exp(p0); }
  void m191(Decimal p0, Integer p1) { System.Math.exp(p0, p1); }
  void m192(Double p0) { System.Math.log(p0); }
  void m193(Double p0, Integer p1) { System.Math.log(p0, p1); }
  void m194() { System.Math.log(); }
  void m195() { System.Math.log(null); }
  void m196(Time p0) { System.Math.log(p0); }
  void m197(Decimal p0, Integer p1) { System.Math.log(p0, p1); }
  void m198(Double p0) { System.Math.log10(p0); }
  void m199(Double p0, Integer p1) { System.Math.log10(p0, p1); }
}
// next class
public class Sb_Nb_Call_18C {
  void m0() { System.Math.log10(); }
  void m1() { System.Math.log10(null); }
  void m2(Time p0) { System.Math.log10(p0); }
  void m3(Decimal p0, Integer p1) { System.Math.log10(p0, p1); }
  void m4(Double p0) { System.Math.signum(p0); }
  void m5(Double p0, Integer p1) { System.Math.signum(p0, p1); }
  void m6() { System.Math.signum(); }
  void m7() { System.Math.signum(null); }
  void m8(Time p0) { System.Math.signum(p0); }
  void m9(Decimal p0, Integer p1) { System.Math.signum(p0, p1); }
  void m10(Double p0) { System.Math.sin(p0); }
  void m11(Double p0, Integer p1) { System.Math.sin(p0, p1); }
  void m12() { System.Math.sin(); }
  void m13() { System.Math.sin(null); }
  void m14(Time p0) { System.Math.sin(p0); }
  void m15(Decimal p0, Integer p1) { System.Math.sin(p0, p1); }
  void m16(Double p0) { System.Math.sinh(p0); }
  void m17(Double p0, Integer p1) { System.Math.sinh(p0, p1); }
  void m18() { System.Math.sinh(); }
  void m19() { System.Math.sinh(null); }
  void m20(Time p0) { System.Math.sinh(p0); }
  void m21(Decimal p0, Integer p1) { System.Math.sinh(p0, p1); }
  void m22(Double p0) { System.Math.tan(p0); }
  void m23(Double p0, Integer p1) { System.Math.tan(p0, p1); }
  void m24() { System.Math.tan(); }
  void m25() { System.Math.tan(null); }
  void m26(Time p0) { System.Math.tan(p0); }
  void m27(Decimal p0, Integer p1) { System.Math.tan(p0, p1); }
  void m28(Double p0) { System.Math.tanh(p0); }
  void m29(Double p0, Integer p1) { System.Math.tanh(p0, p1); }
  void m30() { System.Math.tanh(); }
  void m31() { System.Math.tanh(null); }
  void m32(Time p0) { System.Math.tanh(p0); }
  void m33(Decimal p0, Integer p1) { System.Math.tanh(p0, p1); }
  void m34(Integer p0, Integer p1) { System.Math.mod(p0, p1); }
  void m35(Integer p0, Integer p1, Integer p2) { System.Math.mod(p0, p1, p2); }
  void m36(Integer p0) { System.Math.mod(p0); }
  void m37(Double p0, Integer p1) { System.Math.mod(p0, p1); }
  void m38(Time p0, Integer p1) { System.Math.mod(p0, p1); }
  void m39(Long p0, Long p1, Integer p2) { System.Math.mod(p0, p1, p2); }
  void m40(Long p0) { System.Math.mod(p0); }
  void m41(Integer p0) { System.Math.abs(p0); }
  void m42(Integer p0, Integer p1) { System.Math.abs(p0, p1); }
  void m43() { System.Math.abs(); }
  void m44() { System.Math.abs(null); }
  void m45(Time p0) { System.Math.abs(p0); }
  void m46(Long p0, Integer p1) { System.Math.abs(p0, p1); }
  void m47(Integer p0, Integer p1) { System.Math.max(p0, p1); }
  void m48(Integer p0, Integer p1, Integer p2) { System.Math.max(p0, p1, p2); }
  void m49(Integer p0) { System.Math.max(p0); }
  void m50(Time p0, Integer p1) { System.Math.max(p0, p1); }
  void m51(SObject p0, Integer p1) { System.Math.max(p0, p1); }
  void m52(Long p0, Long p1, Integer p2) { System.Math.max(p0, p1, p2); }
  void m53(Long p0) { System.Math.max(p0); }
  void m54(Integer p0, Integer p1) { System.Math.min(p0, p1); }
  void m55(Integer p0, Integer p1, Integer p2) { System.Math.min(p0, p1, p2); }
  void m56(Integer p0) { System.Math.min(p0); }
  void m57(Time p0, Integer p1) { System.Math.min(p0, p1); }
  void m58(SObject p0, Integer p1) { System.Math.min(p0, p1); }
  void m59(Long p0, Long p1, Integer p2) { System.Math.min(p0, p1, p2); }
  void m60(Long p0) { System.Math.min(p0); }
  void m61(Double p0) { System.Math.round(p0); }
  void m62(Double p0, Integer p1) { System.Math.round(p0, p1); }
  void m63() { System.Math.round(); }
  void m64() { System.Math.round(null); }
  void m65(Time p0) { System.Math.round(p0); }
  void m66(Decimal p0, Integer p1) { System.Math.round(p0, p1); }
  void m67(Decimal p0) { System.Math.roundToLong(p0); }
  void m68(Decimal p0, Integer p1) { System.Math.roundToLong(p0, p1); }
  void m69() { System.Math.roundToLong(); }
  void m70(Time p0) { System.Math.roundToLong(p0); }
  void m71(Double p0, Integer p1) { System.Math.roundToLong(p0, p1); }
  void m72() { System.Math.random(); }
  void m73(Integer p0) { System.Math.random(p0); }
  void m74(Decimal p0) { System.Math.rint(p0); }
  void m75(Decimal p0, Integer p1) { System.Math.rint(p0, p1); }
  void m76() { System.Math.rint(); }
  void m77() { System.Math.rint(null); }
  void m78(Time p0) { System.Math.rint(p0); }
  void m79(Double p0, Integer p1) { System.Math.rint(p0, p1); }
  void m80(Double p0) { System.Math.floor(p0); }
  void m81(Double p0, Integer p1) { System.Math.floor(p0, p1); }
  void m82() { System.Math.floor(); }
  void m83() { System.Math.floor(null); }
  void m84(Time p0) { System.Math.floor(p0); }
  void m85(Decimal p0, Integer p1) { System.Math.floor(p0, p1); }
  void m86(Double p0) { System.Math.ceil(p0); }
  void m87(Double p0, Integer p1) { System.Math.ceil(p0, p1); }
  void m88() { System.Math.ceil(); }
  void m89() { System.Math.ceil(null); }
  void m90(Time p0) { System.Math.ceil(p0); }
  void m91(Decimal p0, Integer p1) { System.Math.ceil(p0, p1); }
  void m92(Double p0, Double p1) { System.Math.pow(p0, p1); }
  void m93(Double p0, Double p1, Integer p2) { System.Math.pow(p0, p1, p2); }
  void m94(Double p0) { System.Math.pow(p0); }
  void m95(Time p0, Double p1) { System.Math.pow(p0, p1); }
  void m96(SObject p0, Double p1) { System.Math.pow(p0, p1); }
  void m97(Double p0) { System.Math.sqrt(p0); }
  void m98(Double p0, Integer p1) { System.Math.sqrt(p0, p1); }
  void m99() { System.Math.sqrt(); }
  void m100() { System.Math.sqrt(null); }
  void m101(Time p0) { System.Math.sqrt(p0); }
  void m102(Decimal p0, Integer p1) { System.Math.sqrt(p0, p1); }
  void m103(String p0) { System.Pattern.compile(p0); }
  void m104(String p0, Integer p1) { System.Pattern.compile(p0, p1); }
  void m105() { System.Pattern.compile(); }
  void m106(Long p0) { System.Pattern.compile(p0); }
  void m107(String p0, String p1) { System.Pattern.matches(p0, p1); }
  void m108(String p0, String p1, Integer p2) { System.Pattern.matches(p0, p1, p2); }
  void m109(String p0) { System.Pattern.matches(p0); }
  void m110(Long p0, String p1) { System.Pattern.matches(p0, p1); }
  void m111(Double p0, String p1) { System.Pattern.matches(p0, p1); }
  void m112(String p0) { System.Pattern.quote(p0); }
  void m113(String p0, Integer p1) { System.Pattern.quote(p0, p1); }
  void m114() { System.Pattern.quote(); }
  void m115(Long p0) { System.Pattern.quote(p0); }
  void m116(System.Pattern v, String p0) { v.matcher(p0); }
  void m117(System.Pattern v, String p0, Integer p1) { v.matcher(p0, p1); }
  void m118(System.Pattern v) { v.matcher(); }
  void m119(System.Pattern v, Long p0) { v.matcher(p0); }
  void m120(System.Pattern v) { v.pattern(); }
  void m121(System.Pattern v, Integer p0) { v.pattern(p0); }
  void m122(System.Pattern v, String p0) { v.split(p0); }
  void m123(System.Pattern v, String p0, Integer p1) { v.split(p0, p1); }
  void m124(System.Pattern v) { v.split(); }
  void m125(System.Pattern v, Long p0) { v.split(p0); }
  void m126(System.Pattern v, String p0, Integer p1, Integer p2) { v.split(p0, p1, p2); }
  void m127(System.Pattern v, Long p0, Integer p1) { v.split(p0, p1); }
  void m128(System.Pattern v, Double p0, Integer p1) { v.split(p0, p1); }
  void m129(System.Pattern v) { v.toString(); }
  void m130(System.Pattern v, Integer p0) { v.toString(p0); }
  void m131(String p0) { System.Matcher.quoteReplacement(p0); }
  void m132(String p0, Integer p1) { System.Matcher.quoteReplacement(p0, p1); }
  void m133() { System.Matcher.quoteReplacement(); }
  void m134(Long p0) { System.Matcher.quoteReplacement(p0); }
  void m135(System.Matcher v) { v.matches(); }
  void m136(System.Matcher v, Integer p0) { v.matches(p0); }
  void m137(System.Matcher v) { v.lookingAt(); }
  void m138(System.Matcher v, Integer p0) { v.lookingAt(p0); }
  void m139(System.Matcher v) { v.find(); }
  void m140(System.Matcher v, Integer p0, Integer p1) { v.find(p0, p1); }
  void m141(System.Matcher v, Long p0) { v.find(p0); }
  void m142(System.Matcher v, Double p0) { v.find(p0); }
  void m143(System.Matcher v) { v.reset(); }
  void m144(System.Matcher v, Integer p0) { v.reset(p0); }
  void m145(System.Matcher v, String p0, Integer p1) { v.reset(p0, p1); }
  void m146(System.Matcher v, Long p0) { v.reset(p0); }
  void m147(System.Matcher v) { v.group(); }
  void m148(System.Matcher v, Integer p0, Integer p1) { v.group(p0, p1); }
  void m149(System.Matcher v, Long p0) { v.group(p0); }
  void m150(System.Matcher v, Double p0) { v.group(p0); }
  void m151(System.Matcher v) { v.groupCount(); }
  void m152(System.Matcher v, Integer p0) { v.groupCount(p0); }
  void m153(System.Matcher v) { v.start(); }
  void m154(System.Matcher v, Integer p0, Integer p1) { v.start(p0, p1); }
  void m155(System.Matcher v, Long p0) { v.start(p0); }
  void m156(System.Matcher v, Double p0) { v.start(p0); }
  void m157(System.Matcher v) { v.end(); }
  void m158(System.Matcher v, Integer p0, Integer p1) { v.end(p0, p1); }
  void m159(System.Matcher v, Long p0) { v.end(p0); }
  void m160(System.Matcher v, Double p0) { v.end(p0); }
  void m161(System.Matcher v, String p0) { v.replaceAll(p0); }
  void m162(System.Matcher v, String p0, Integer p1) { v.replaceAll(p0, p1); }
  void m163(System.Matcher v) { v.replaceAll(); }
  void m164(System.Matcher v, Long p0) { v.replaceAll(p0); }
  void m165(System.Matcher v, String p0) { v.replaceFirst(p0); }
  void m166(System.Matcher v, String p0, Integer p1) { v.replaceFirst(p0, p1); }
  void m167(System.Matcher v) { v.replaceFirst(); }
  void m168(System.Matcher v, Long p0) { v.replaceFirst(p0); }
  void m169(System.Matcher v) { v.pattern(); }
  void m170(System.Matcher v, Integer p0) { v.pattern(p0); }
  void m171(System.Matcher v, Integer p0, Integer p1) { v.region(p0, p1); }
  void m172(System.Matcher v, Integer p0, Integer p1, Integer p2) { v.region(p0, p1, p2); }
  void m173(System.Matcher v, Integer p0) { v.region(p0); }
  void m174(System.Matcher v, Long p0, Integer p1) { v.region(p0, p1); }
  void m175(System.Matcher v, Double p0, Integer p1) { v.region(p0, p1); }
  void m176(System.Matcher v) { v.regionStart(); }
  void m177(System.Matcher v, Integer p0) { v.regionStart(p0); }
  void m178(System.Matcher v) { v.regionEnd(); }
  void m179(System.Matcher v, Integer p0) { v.regionEnd(p0); }
  void m180(System.Matcher v) { v.hasAnchoringBounds(); }
  void m181(System.Matcher v, Integer p0) { v.hasAnchoringBounds(p0); }
  void m182(System.Matcher v) { v.hasTransparentBounds(); }
  void m183(System.Matcher v, Integer p0) { v.hasTransparentBounds(p0); }
  void m184(System.Matcher v, Boolean p0) { v.useAnchoringBounds(p0); }
  void m185(System.Matcher v, Boolean p0, Integer p1) { v.useAnchoringBounds(p0, p1); }
  void m186(System.Matcher v) { v.useAnchoringBounds(); }
  void m187(System.Matcher v, Long p0) { v.useAnchoringBounds(p0); }
  void m188(System.Matcher v, Boolean p0) { v.useTransparentBounds(p0); }
  void m189(System.Matcher v, Boolean p0, Integer p1) { v.useTransparentBounds(p0, p1); }
  void m190(System.Matcher v) { v.useTransparentBounds(); }
  void m191(System.Matcher v, Long p0) { v.useTransparentBounds(p0); }
  void m192(System.Matcher v, Pattern p0) { v.usePattern(p0); }
  void m193(System.Matcher v, Pattern p0, Integer p1) { v.usePattern(p0, p1); }
  void m194(System.Matcher v) { v.usePattern(); }
  void m195(System.Matcher v, Long p0) { v.usePattern(p0); }
  void m196(System.Matcher v, System.Pattern p0, Integer p1) { v.usePattern(p0, p1); }
  void m197(System.Matcher v) { v.hitEnd(); }
  void m198(System.Matcher v, Integer p0) { v.hitEnd(p0); }
  void m199(System.Matcher v) { v.requireEnd(); }
}
// next class
public class Sb_Nb_Call_19C {
  void m0(System.Matcher v, Integer p0) { v.requireEnd(p0); }
  void m1(System.Matcher v) { v.toString(); }
  void m2(System.Matcher v, Integer p0) { v.toString(p0); }
  void m3(System.SelectOption v) { v.getValue(); }
  void m4(System.SelectOption v, Integer p0) { v.getValue(p0); }
  void m5(System.SelectOption v) { v.getLabel(); }
  void m6(System.SelectOption v, Integer p0) { v.getLabel(p0); }
  void m7(System.SelectOption v) { v.getDisabled(); }
  void m8(System.SelectOption v, Integer p0) { v.getDisabled(p0); }
  void m9(System.SelectOption v) { v.getEscapeItem(); }
  void m10(System.SelectOption v, Integer p0) { v.getEscapeItem(p0); }
  void m11(System.SelectOption v, String p0) { v.setValue(p0); }
  void m12(System.SelectOption v, String p0, Integer p1) { v.setValue(p0, p1); }
  void m13(System.SelectOption v) { v.setValue(); }
  void m14(System.SelectOption v, Long p0) { v.setValue(p0); }
  void m15(System.SelectOption v, String p0) { v.setLabel(p0); }
  void m16(System.SelectOption v, String p0, Integer p1) { v.setLabel(p0, p1); }
  void m17(System.SelectOption v) { v.setLabel(); }
  void m18(System.SelectOption v, Long p0) { v.setLabel(p0); }
  void m19(System.SelectOption v, Boolean p0) { v.setDisabled(p0); }
  void m20(System.SelectOption v, Boolean p0, Integer p1) { v.setDisabled(p0, p1); }
  void m21(System.SelectOption v) { v.setDisabled(); }
  void m22(System.SelectOption v, Long p0) { v.setDisabled(p0); }
  void m23(System.SelectOption v, Boolean p0) { v.setEscapeItem(p0); }
  void m24(System.SelectOption v, Boolean p0, Integer p1) { v.setEscapeItem(p0, p1); }
  void m25(System.SelectOption v) { v.setEscapeItem(); }
  void m26(System.SelectOption v, Long p0) { v.setEscapeItem(p0); }
  void m27(System.SelectOption v, Object p0) { v.equals(p0); }
  void m28(System.SelectOption v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m29(System.SelectOption v) { v.equals(); }
  void m30(System.SelectOption v) { v.hashCode(); }
  void m31(System.SelectOption v, Integer p0) { v.hashCode(p0); }
  void m32(System.SelectOption v) { v.toString(); }
  void m33(System.SelectOption v, Integer p0) { v.toString(p0); }
  void m34(List<Integer> p0) { String.fromCharArray(p0); }
  void m35(List<Integer> p0, Integer p1) { String.fromCharArray(p0, p1); }
  void m36() { String.fromCharArray(); }
  void m37(Long p0) { String.fromCharArray(p0); }
  void m38() { String.valueOf(); }
  void m39(Datetime p0) { String.valueOfGmt(p0); }
  void m40(Datetime p0, Integer p1) { String.valueOfGmt(p0, p1); }
  void m41() { String.valueOfGmt(); }
  void m42(Long p0) { String.valueOfGmt(p0); }
  void m43(String p0) { String.isBlank(p0); }
  void m44(String p0, Integer p1) { String.isBlank(p0, p1); }
  void m45() { String.isBlank(); }
  void m46(Long p0) { String.isBlank(p0); }
  void m47(String p0) { String.isNotBlank(p0); }
  void m48(String p0, Integer p1) { String.isNotBlank(p0, p1); }
  void m49() { String.isNotBlank(); }
  void m50(Long p0) { String.isNotBlank(p0); }
  void m51(String p0) { String.isEmpty(p0); }
  void m52(String p0, Integer p1) { String.isEmpty(p0, p1); }
  void m53() { String.isEmpty(); }
  void m54(Long p0) { String.isEmpty(p0); }
  void m55(String p0) { String.isNotEmpty(p0); }
  void m56(String p0, Integer p1) { String.isNotEmpty(p0, p1); }
  void m57() { String.isNotEmpty(); }
  void m58(Long p0) { String.isNotEmpty(p0); }
  void m59(String p0) { String.escapeSingleQuotes(p0); }
  void m60(String p0, Integer p1) { String.escapeSingleQuotes(p0, p1); }
  void m61() { String.escapeSingleQuotes(); }
  void m62(Long p0) { String.escapeSingleQuotes(p0); }
  void m63(String p0, List<Object> p1) { String.format(p0, p1); }
  void m64(String p0, List<Object> p1, Integer p2) { String.format(p0, p1, p2); }
  void m65(String p0) { String.format(p0); }
  void m66(Long p0, List<Object> p1) { String.format(p0, p1); }
  void m67(Double p0, List<Object> p1) { String.format(p0, p1); }
  void m68(Object p0, String p1, Integer p2) { String.join(p0, p1, p2); }
  void m69(Object p0) { String.join(p0); }
  void m70(String p1) { String.join(null, p1); }
  void m71(Object p0, Long p1) { String.join(p0, p1); }
  void m72(Object p0, Double p1) { String.join(p0, p1); }
  void m73(String v, Integer p0) { v.left(p0); }
  void m74(String v, Integer p0, Integer p1) { v.left(p0, p1); }
  void m75(String v) { v.left(); }
  void m76(String v, Long p0) { v.left(p0); }
  void m77(String v, Integer p0) { v.to15(p0); }
  void m78(String v) { v.trim(); }
  void m79(String v, Integer p0) { v.trim(p0); }
  void m80(String v, String p0, String p1) { v.replace(p0, p1); }
  void m81(String v, String p0, String p1, Integer p2) { v.replace(p0, p1, p2); }
  void m82(String v, String p0) { v.replace(p0); }
  void m83(String v, Long p0, String p1) { v.replace(p0, p1); }
  void m84(String v, Double p0, String p1) { v.replace(p0, p1); }
  void m85(String v, String p0, String p1) { v.replaceAll(p0, p1); }
  void m86(String v, String p0, String p1, Integer p2) { v.replaceAll(p0, p1, p2); }
  void m87(String v, String p0) { v.replaceAll(p0); }
  void m88(String v, Long p0, String p1) { v.replaceAll(p0, p1); }
  void m89(String v, Double p0, String p1) { v.replaceAll(p0, p1); }
  void m90(String v, String p0, String p1) { v.replaceFirst(p0, p1); }
  void m91(String v, String p0, String p1, Integer p2) { v.replaceFirst(p0, p1, p2); }
  void m92(String v, String p0) { v.replaceFirst(p0); }
  void m93(String v, Long p0, String p1) { v.replaceFirst(p0, p1); }
  void m94(String v, Double p0, String p1) { v.replaceFirst(p0, p1); }
  void m95(String v, String p0) { v.split(p0); }
  void m96(String v, String p0, Integer p1) { v.split(p0, p1); }
  void m97(String v) { v.split(); }
  void m98(String v, Long p0) { v.split(p0); }
  void m99(String v, String p0, Integer p1, Integer p2) { v.split(p0, p1, p2); }
  void m100(String v, Long p0, Integer p1) { v.split(p0, p1); }
  void m101(String v, Double p0, Integer p1) { v.split(p0, p1); }
  void m102(String v, String p0) { v.contains(p0); }
  void m103(String v, String p0, Integer p1) { v.contains(p0, p1); }
  void m104(String v) { v.contains(); }
  void m105(String v, Long p0) { v.contains(p0); }
  void m106(String v, String p0) { v.containsIgnoreCase(p0); }
  void m107(String v, String p0, Integer p1) { v.containsIgnoreCase(p0, p1); }
  void m108(String v) { v.containsIgnoreCase(); }
  void m109(String v, Long p0) { v.containsIgnoreCase(p0); }
  void m110(String v, String p0) { v.equalsIgnoreCase(p0); }
  void m111(String v, String p0, Integer p1) { v.equalsIgnoreCase(p0, p1); }
  void m112(String v) { v.equalsIgnoreCase(); }
  void m113(String v, Long p0) { v.equalsIgnoreCase(p0); }
  void m114(String v, Object p0) { v.equals(p0); }
  void m115(String v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m116(String v) { v.equals(); }
  void m117(String v, String p0) { v.compareTo(p0); }
  void m118(String v, String p0, Integer p1) { v.compareTo(p0, p1); }
  void m119(String v) { v.compareTo(); }
  void m120(String v, Long p0) { v.compareTo(p0); }
  void m121(String v) { v.hashCode(); }
  void m122(String v, Integer p0) { v.hashCode(p0); }
  void m123(String v) { v.toUpperCase(); }
  void m124(String v, Integer p0) { v.toUpperCase(p0); }
  void m125(String v, String p0, Integer p1) { v.toUpperCase(p0, p1); }
  void m126(String v, Long p0) { v.toUpperCase(p0); }
  void m127(String v, String p0) { v.indexOf(p0); }
  void m128(String v, String p0, Integer p1) { v.indexOf(p0, p1); }
  void m129(String v) { v.indexOf(); }
  void m130(String v, Long p0) { v.indexOf(p0); }
  void m131(String v, String p0, Integer p1, Integer p2) { v.indexOf(p0, p1, p2); }
  void m132(String v, Long p0, Integer p1) { v.indexOf(p0, p1); }
  void m133(String v, Double p0, Integer p1) { v.indexOf(p0, p1); }
  void m134(String v, String p0) { v.indexOfIgnoreCase(p0); }
  void m135(String v, String p0, Integer p1) { v.indexOfIgnoreCase(p0, p1); }
  void m136(String v) { v.indexOfIgnoreCase(); }
  void m137(String v, Long p0) { v.indexOfIgnoreCase(p0); }
  void m138(String v, String p0, Integer p1, Integer p2) { v.indexOfIgnoreCase(p0, p1, p2); }
  void m139(String v, Long p0, Integer p1) { v.indexOfIgnoreCase(p0, p1); }
  void m140(String v, Double p0, Integer p1) { v.indexOfIgnoreCase(p0, p1); }
  void m141(String v, String p0) { v.lastIndexOfIgnoreCase(p0); }
  void m142(String v, String p0, Integer p1) { v.lastIndexOfIgnoreCase(p0, p1); }
  void m143(String v) { v.lastIndexOfIgnoreCase(); }
  void m144(String v, Long p0) { v.lastIndexOfIgnoreCase(p0); }
  void m145(String v, String p0, Integer p1, Integer p2) { v.lastIndexOfIgnoreCase(p0, p1, p2); }
  void m146(String v, Long p0, Integer p1) { v.lastIndexOfIgnoreCase(p0, p1); }
  void m147(String v, Double p0, Integer p1) { v.lastIndexOfIgnoreCase(p0, p1); }
  void m148(String v, String p0) { v.lastIndexOf(p0); }
  void m149(String v, String p0, Integer p1) { v.lastIndexOf(p0, p1); }
  void m150(String v) { v.lastIndexOf(); }
  void m151(String v, Long p0) { v.lastIndexOf(p0); }
  void m152(String v, String p0, Integer p1, Integer p2) { v.lastIndexOf(p0, p1, p2); }
  void m153(String v, Long p0, Integer p1) { v.lastIndexOf(p0, p1); }
  void m154(String v, Double p0, Integer p1) { v.lastIndexOf(p0, p1); }
  void m155(String v, String p0) { v.endsWith(p0); }
  void m156(String v, String p0, Integer p1) { v.endsWith(p0, p1); }
  void m157(String v) { v.endsWith(); }
  void m158(String v, Long p0) { v.endsWith(p0); }
  void m159(String v, String p0) { v.endsWithIgnoreCase(p0); }
  void m160(String v, String p0, Integer p1) { v.endsWithIgnoreCase(p0, p1); }
  void m161(String v) { v.endsWithIgnoreCase(); }
  void m162(String v, Long p0) { v.endsWithIgnoreCase(p0); }
  void m163(String v, String p0) { v.startsWithIgnoreCase(p0); }
  void m164(String v, String p0, Integer p1) { v.startsWithIgnoreCase(p0, p1); }
  void m165(String v) { v.startsWithIgnoreCase(); }
  void m166(String v, Long p0) { v.startsWithIgnoreCase(p0); }
  void m167(String v) { v.capitalize(); }
  void m168(String v, Integer p0) { v.capitalize(p0); }
  void m169(String v) { v.uncapitalize(); }
  void m170(String v, Integer p0) { v.uncapitalize(p0); }
  void m171(String v, Integer p0) { v.abbreviate(p0); }
  void m172(String v, Integer p0, Integer p1) { v.abbreviate(p0, p1); }
  void m173(String v) { v.abbreviate(); }
  void m174(String v, Long p0) { v.abbreviate(p0); }
  void m175(String v, Integer p0, Integer p1, Integer p2) { v.abbreviate(p0, p1, p2); }
  void m176(String v, Long p0, Integer p1) { v.abbreviate(p0, p1); }
  void m177(String v, Double p0, Integer p1) { v.abbreviate(p0, p1); }
  void m178(String v, String p0) { v.removeEnd(p0); }
  void m179(String v, String p0, Integer p1) { v.removeEnd(p0, p1); }
  void m180(String v) { v.removeEnd(); }
  void m181(String v, Long p0) { v.removeEnd(p0); }
  void m182(String v, String p0) { v.removeStart(p0); }
  void m183(String v, String p0, Integer p1) { v.removeStart(p0, p1); }
  void m184(String v) { v.removeStart(); }
  void m185(String v, Long p0) { v.removeStart(p0); }
  void m186(String v, String p0) { v.removeStartIgnoreCase(p0); }
  void m187(String v, String p0, Integer p1) { v.removeStartIgnoreCase(p0, p1); }
  void m188(String v) { v.removeStartIgnoreCase(); }
  void m189(String v, Long p0) { v.removeStartIgnoreCase(p0); }
  void m190(String v, String p0) { v.removeEndIgnoreCase(p0); }
  void m191(String v, String p0, Integer p1) { v.removeEndIgnoreCase(p0, p1); }
  void m192(String v) { v.removeEndIgnoreCase(); }
  void m193(String v, Long p0) { v.removeEndIgnoreCase(p0); }
  void m194(String v, String p0) { v.remove(p0); }
  void m195(String v, String p0, Integer p1) { v.remove(p0, p1); }
  void m196(String v) { v.remove(); }
  void m197(String v, Long p0) { v.remove(p0); }
  void m198(String v, String p0) { v.substringBefore(p0); }
  void m199(String v, String p0, Integer p1) { v.substringBefore(p0, p1); }
}
// next class
public class Sb_Nb_Call_20C {
  void m0(String v) { v.substringBefore(); }
  void m1(String v, Long p0) { v.substringBefore(p0); }
  void m2(String v, String p0) { v.substringAfter(p0); }
  void m3(String v, String p0, Integer p1) { v.substringAfter(p0, p1); }
  void m4(String v) { v.substringAfter(); }
  void m5(String v, Long p0) { v.substringAfter(p0); }
  void m6(String v, String p0) { v.substringBeforeLast(p0); }
  void m7(String v, String p0, Integer p1) { v.substringBeforeLast(p0, p1); }
  void m8(String v) { v.substringBeforeLast(); }
  void m9(String v, Long p0) { v.substringBeforeLast(p0); }
  void m10(String v, String p0) { v.substringAfterLast(p0); }
  void m11(String v, String p0, Integer p1) { v.substringAfterLast(p0, p1); }
  void m12(String v) { v.substringAfterLast(); }
  void m13(String v, Long p0) { v.substringAfterLast(p0); }
  void m14(String v, String p0) { v.substringBetween(p0); }
  void m15(String v, String p0, Integer p1) { v.substringBetween(p0, p1); }
  void m16(String v) { v.substringBetween(); }
  void m17(String v, Long p0) { v.substringBetween(p0); }
  void m18(String v, String p0, String p1) { v.substringBetween(p0, p1); }
  void m19(String v, String p0, String p1, Integer p2) { v.substringBetween(p0, p1, p2); }
  void m20(String v, Long p0, String p1) { v.substringBetween(p0, p1); }
  void m21(String v, Integer p0) { v.leftPad(p0); }
  void m22(String v, Integer p0, Integer p1) { v.leftPad(p0, p1); }
  void m23(String v) { v.leftPad(); }
  void m24(String v, Long p0) { v.leftPad(p0); }
  void m25(String v, Integer p0, String p1) { v.leftPad(p0, p1); }
  void m26(String v, Integer p0, String p1, Integer p2) { v.leftPad(p0, p1, p2); }
  void m27(String v, Long p0, String p1) { v.leftPad(p0, p1); }
  void m28(String v, Integer p0) { v.rightPad(p0); }
  void m29(String v, Integer p0, Integer p1) { v.rightPad(p0, p1); }
  void m30(String v) { v.rightPad(); }
  void m31(String v, Long p0) { v.rightPad(p0); }
  void m32(String v, Integer p0, String p1) { v.rightPad(p0, p1); }
  void m33(String v, Integer p0, String p1, Integer p2) { v.rightPad(p0, p1, p2); }
  void m34(String v, Long p0, String p1) { v.rightPad(p0, p1); }
  void m35(String v, Integer p0) { v.right(p0); }
  void m36(String v, Integer p0, Integer p1) { v.right(p0, p1); }
  void m37(String v) { v.right(); }
  void m38(String v, Long p0) { v.right(p0); }
  void m39(String v, Integer p0, Integer p1) { v.mid(p0, p1); }
  void m40(String v, Integer p0, Integer p1, Integer p2) { v.mid(p0, p1, p2); }
  void m41(String v, Integer p0) { v.mid(p0); }
  void m42(String v, Long p0, Integer p1) { v.mid(p0, p1); }
  void m43(String v, Double p0, Integer p1) { v.mid(p0, p1); }
  void m44(String v) { v.getChars(); }
  void m45(String v, Integer p0) { v.getChars(p0); }
  void m46(String v, Integer p0) { v.charAt(p0); }
  void m47(String v, Integer p0, Integer p1) { v.charAt(p0, p1); }
  void m48(String v) { v.charAt(); }
  void m49(String v, Long p0) { v.charAt(p0); }
  void m50(String v) { v.normalizeSpace(); }
  void m51(String v, Integer p0) { v.normalizeSpace(p0); }
  void m52(String v) { v.reverse(); }
  void m53(String v, Integer p0) { v.reverse(p0); }
  void m54(String v, String p0) { v.countMatches(p0); }
  void m55(String v, String p0, Integer p1) { v.countMatches(p0, p1); }
  void m56(String v) { v.countMatches(); }
  void m57(String v, Long p0) { v.countMatches(p0); }
  void m58(String v) { v.isNumeric(); }
  void m59(String v, Integer p0) { v.isNumeric(p0); }
  void m60(String v) { v.isAlpha(); }
  void m61(String v, Integer p0) { v.isAlpha(p0); }
  void m62(String v) { v.isAlphanumeric(); }
  void m63(String v, Integer p0) { v.isAlphanumeric(p0); }
  void m64(String v) { v.isWhitespace(); }
  void m65(String v, Integer p0) { v.isWhitespace(p0); }
  void m66(String v) { v.isAllUpperCase(); }
  void m67(String v, Integer p0) { v.isAllUpperCase(p0); }
  void m68(String v) { v.isAllLowerCase(); }
  void m69(String v, Integer p0) { v.isAllLowerCase(p0); }
  void m70(String v, String p0) { v.containsAny(p0); }
  void m71(String v, String p0, Integer p1) { v.containsAny(p0, p1); }
  void m72(String v) { v.containsAny(); }
  void m73(String v, Long p0) { v.containsAny(p0); }
  void m74(String v, String p0) { v.containsNone(p0); }
  void m75(String v, String p0, Integer p1) { v.containsNone(p0, p1); }
  void m76(String v) { v.containsNone(); }
  void m77(String v, Long p0) { v.containsNone(p0); }
  void m78(String v, String p0) { v.containsOnly(p0); }
  void m79(String v, String p0, Integer p1) { v.containsOnly(p0, p1); }
  void m80(String v) { v.containsOnly(); }
  void m81(String v, Long p0) { v.containsOnly(p0); }
  void m82(String v) { v.deleteWhitespace(); }
  void m83(String v, Integer p0) { v.deleteWhitespace(p0); }
  void m84(String v, String p0) { v.difference(p0); }
  void m85(String v, String p0, Integer p1) { v.difference(p0, p1); }
  void m86(String v) { v.difference(); }
  void m87(String v, Long p0) { v.difference(p0); }
  void m88(String v) { v.stripHtmlTags(); }
  void m89(String v, Integer p0) { v.stripHtmlTags(p0); }
  void m90(String v) { v.escapeEcmaScript(); }
  void m91(String v, Integer p0) { v.escapeEcmaScript(p0); }
  void m92(String v) { v.escapeXml(); }
  void m93(String v, Integer p0) { v.escapeXml(p0); }
  void m94(String v) { v.unescapeXml(); }
  void m95(String v, Integer p0) { v.unescapeXml(p0); }
  void m96(String v) { v.unescapeJava(); }
  void m97(String v, Integer p0) { v.unescapeJava(p0); }
  void m98(String v) { v.escapeHtml4(); }
  void m99(String v, Integer p0) { v.escapeHtml4(p0); }
  void m100(String v) { v.unescapeHtml4(); }
  void m101(String v, Integer p0) { v.unescapeHtml4(p0); }
  void m102(String v) { v.splitByCharacterType(); }
  void m103(String v, Integer p0) { v.splitByCharacterType(p0); }
  void m104(String v, Integer p0) { v.substring(p0); }
  void m105(String v, Integer p0, Integer p1) { v.substring(p0, p1); }
  void m106(String v) { v.substring(); }
  void m107(String v, Long p0) { v.substring(p0); }
  void m108(String v, Integer p0, Integer p1, Integer p2) { v.substring(p0, p1, p2); }
  void m109(String v, Long p0, Integer p1) { v.substring(p0, p1); }
  void m110(String v, Double p0, Integer p1) { v.substring(p0, p1); }
  void m111(String v) { v.length(); }
  void m112(String v, Integer p0) { v.length(p0); }
  void m113(String v, Integer p0) { v.repeat(p0); }
  void m114(String v, Integer p0, Integer p1) { v.repeat(p0, p1); }
  void m115(String v) { v.repeat(); }
  void m116(String v, Long p0) { v.repeat(p0); }
  void m117(String v, String p0, Integer p1) { v.repeat(p0, p1); }
  void m118(String v, String p0, Integer p1, Integer p2) { v.repeat(p0, p1, p2); }
  void m119(String v, Long p0, Integer p1) { v.repeat(p0, p1); }
  void m120(String v) { v.toLowerCase(); }
  void m121(String v, Integer p0) { v.toLowerCase(p0); }
  void m122(String v, String p0, Integer p1) { v.toLowerCase(p0, p1); }
  void m123(String v, Long p0) { v.toLowerCase(p0); }
  void m124(String v) { v.swapCase(); }
  void m125(String v, Integer p0) { v.swapCase(p0); }
  void m126(String v) { v.isAsciiPrintable(); }
  void m127(String v, Integer p0) { v.isAsciiPrintable(p0); }
  void m128(String v, String p0) { v.indexOfAny(p0); }
  void m129(String v, String p0, Integer p1) { v.indexOfAny(p0, p1); }
  void m130(String v) { v.indexOfAny(); }
  void m131(String v, Long p0) { v.indexOfAny(p0); }
  void m132(String v, String p0) { v.indexOfAnyBut(p0); }
  void m133(String v, String p0, Integer p1) { v.indexOfAnyBut(p0, p1); }
  void m134(String v) { v.indexOfAnyBut(); }
  void m135(String v, Long p0) { v.indexOfAnyBut(p0); }
  void m136(String v, String p0) { v.indexOfDifference(p0); }
  void m137(String v, String p0, Integer p1) { v.indexOfDifference(p0, p1); }
  void m138(String v) { v.indexOfDifference(); }
  void m139(String v, Long p0) { v.indexOfDifference(p0); }
  void m140(String v, String p0) { v.getLevenshteinDistance(p0); }
  void m141(String v, String p0, Integer p1) { v.getLevenshteinDistance(p0, p1); }
  void m142(String v) { v.getLevenshteinDistance(); }
  void m143(String v, Long p0) { v.getLevenshteinDistance(p0); }
  void m144(String v, String p0, Integer p1, Integer p2) { v.getLevenshteinDistance(p0, p1, p2); }
  void m145(String v, Long p0, Integer p1) { v.getLevenshteinDistance(p0, p1); }
  void m146(String v, Double p0, Integer p1) { v.getLevenshteinDistance(p0, p1); }
  void m147(String v, Integer p0) { v.center(p0); }
  void m148(String v, Integer p0, Integer p1) { v.center(p0, p1); }
  void m149(String v) { v.center(); }
  void m150(String v, Long p0) { v.center(p0); }
  void m151(String v, Integer p0, String p1) { v.center(p0, p1); }
  void m152(String v, Integer p0, String p1, Integer p2) { v.center(p0, p1, p2); }
  void m153(String v, Long p0, String p1) { v.center(p0, p1); }
  void m154(String v, String p0) { v.startsWith(p0); }
  void m155(String v, String p0, Integer p1) { v.startsWith(p0, p1); }
  void m156(String v) { v.startsWith(); }
  void m157(String v, Long p0) { v.startsWith(p0); }
  void m158(String v, Map<String,Object> p0) { v.template(p0); }
  void m159(String v, Map<String,Object> p0, Integer p1) { v.template(p0, p1); }
  void m160(String v) { v.template(); }
  void m161(String v, Long p0) { v.template(p0); }
  void m162(String v, Map<String, Object> p0, Integer p1) { v.template(p0, p1); }
  void m163(String p0) { System.TimeZone.getTimeZone(p0); }
  void m164(String p0, Integer p1) { System.TimeZone.getTimeZone(p0, p1); }
  void m165() { System.TimeZone.getTimeZone(); }
  void m166(Long p0) { System.TimeZone.getTimeZone(p0); }
  void m167(System.TimeZone v) { v.getID(); }
  void m168(System.TimeZone v, Integer p0) { v.getID(p0); }
  void m169(System.TimeZone v) { v.toString(); }
  void m170(System.TimeZone v, Integer p0) { v.toString(p0); }
  void m171(System.TimeZone v, Object p0) { v.equals(p0); }
  void m172(System.TimeZone v, Object p0, Integer p1) { v.equals(p0, p1); }
  void m173(System.TimeZone v) { v.equals(); }
  void m174(System.TimeZone v) { v.hashCode(); }
  void m175(System.TimeZone v, Integer p0) { v.hashCode(p0); }
  void m176(System.TimeZone v) { v.getDisplayName(); }
  void m177(System.TimeZone v, Integer p0) { v.getDisplayName(p0); }
  void m178(System.TimeZone v, Datetime p0) { v.getOffset(p0); }
  void m179(System.TimeZone v, Datetime p0, Integer p1) { v.getOffset(p0, p1); }
  void m180(System.TimeZone v) { v.getOffset(); }
  void m181(System.TimeZone v, Long p0) { v.getOffset(p0); }
}
