// erased package collections: what takes a List or Map of a managed package, whose signatures name it without its type arguments.
public class Sb_ErasedList {
    private static List<btcdev.CronBuilder> held = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    private static List<btcdev.CronBuilder> crons() {
        return new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    private static void takes(List<btcdev.CronBuilder> x) {}
    private static void overloaded(List<btcdev.CronBuilder> x) {}
    private static void overloaded(Map<String, String> x) {}
    private static void overloaded(List<String> x) {}
    public static void m0(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<btcdev.CronBuilder> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m1(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<Object> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m2(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Iterable<btcdev.CronBuilder> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m3(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Iterable<Object> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m4(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Object x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m5(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<btcdev.CronBuilder> x; x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m6(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        for (btcdev.CronBuilder x : new btcdev.CronBuilder().buildForEveryXMinutes(5)) {}
    }
    public static void m7(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        btcdev.CronBuilder x = new btcdev.CronBuilder().buildForEveryXMinutes(5)[0];
    }
    public static void m8(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        btcdev.CronBuilder x = new btcdev.CronBuilder().buildForEveryXMinutes(5).get(0);
    }
    public static void m9(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Integer x = new btcdev.CronBuilder().buildForEveryXMinutes(5).size();
    }
    public static void m10(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        String x = new btcdev.CronBuilder().buildForEveryXMinutes(5)[0].getCronExpression();
    }
    public static void m11(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        takes(new btcdev.CronBuilder().buildForEveryXMinutes(5));
    }
    public static void m12(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<btcdev.CronBuilder> x = (List<btcdev.CronBuilder>) new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m13(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<btcdev.CronBuilder> x = true ? new btcdev.CronBuilder().buildForEveryXMinutes(5) : null;
    }
    public static void m14(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<btcdev.CronBuilder> x = new btcdev.CronBuilder().buildForEveryXMinutes(5) ?? new List<btcdev.CronBuilder>();
    }
    public static void m15(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        new List<btcdev.CronBuilder>().addAll(new btcdev.CronBuilder().buildForEveryXMinutes(5));
    }
    public static void m16(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<btcdev.CronBuilder> x = new List<btcdev.CronBuilder>(new btcdev.CronBuilder().buildForEveryXMinutes(5));
    }
    public static void m17(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Set<btcdev.CronBuilder> x = new Set<btcdev.CronBuilder>(new btcdev.CronBuilder().buildForEveryXMinutes(5));
    }
    public static void m18(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<btcdev.CronBuilder> x = new btcdev.CronBuilder().buildForEveryXMinutes(5).clone();
    }
    public static void m19(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        new btcdev.CronBuilder().buildForEveryXMinutes(5).add(new btcdev.CronBuilder());
    }
    public static void m20(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Boolean x = new btcdev.CronBuilder().buildForEveryXMinutes(5) == new List<btcdev.CronBuilder>();
    }
    public static void m21(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<btcdev.CronBuilder> x = new btcdev.CronBuilder()?.buildForEveryXMinutes(5);
    }
    public static void m22(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        overloaded(new btcdev.CronBuilder().buildForEveryXMinutes(5));
    }
    public static void m23(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<List<btcdev.CronBuilder>> x = new List<List<btcdev.CronBuilder>>{ new btcdev.CronBuilder().buildForEveryXMinutes(5) };
    }
    public static void m24(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, List<btcdev.CronBuilder>> x = new Map<String, List<btcdev.CronBuilder>>{ 'a' => new btcdev.CronBuilder().buildForEveryXMinutes(5) };
    }
    public static void m25(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<btcdev.Async.Result> x = b.schedule();
    }
    public static void m26(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<SObject> x = s.fetch(0, 1);
    }
    public static void m27(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<Account> x = s.fetch(0, 1);
    }
    public static void m28(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<SObject> x = l.load(new Set<Id>());
    }
    public static void m29(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<Id> x = r.requeued;
    }
    public static void m30(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<String> x = r.requeued;
    }
    public static void m31(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Set<String> x = ((btcdev.QueueableJob) null).retryOnExceptionTypes;
    }
    public static void m32(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        c.jobs = new List<btcdev.QueueableJob>();
    }
    public static void m33(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<btcdev.QueueableJob> x = c.jobs;
    }
    public static void m34(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        c.setJobs(c.jobs);
    }
}
// next class
public class Sb_ErasedMap {
    private static void takesId(Map<Id, String> x) {}
    private static void takesString(Map<String, String> x) {}
    private static Map<String, String> info(btcdev.Async.JobContext j) {
        return j.info;
    }
    public static void m0(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<Id, String> x = r.skipReasonByResultId;
    }
    public static void m1(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<Id, Object> x = r.skipReasonByResultId;
    }
    public static void m2(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Object x = r.skipReasonByResultId;
    }
    public static void m3(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        String x = r.skipReasonByResultId.get(null);
    }
    public static void m4(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Set<Id> x = r.skipReasonByResultId.keySet();
    }
    public static void m5(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<String> x = r.skipReasonByResultId.values();
    }
    public static void m6(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<Id, String> x = new Map<Id, String>(r.skipReasonByResultId);
    }
    public static void m7(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        new Map<Id, String>().putAll(r.skipReasonByResultId);
    }
    public static void m8(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<Id, String> x = (Map<Id, String>) r.skipReasonByResultId;
    }
    public static void m9(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        for (Id x : r.skipReasonByResultId.keySet()) {}
    }
    public static void m10(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<Id, String> x = r.skipReasonByResultId.clone();
    }
    public static void m11(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        r.skipReasonByResultId.put(null, 'a');
    }
    public static void m12(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        takesId(r.skipReasonByResultId);
    }
    public static void m13(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<Id, String> x = true ? r.skipReasonByResultId : null;
    }
    public static void m14(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, String> x = j.info;
    }
    public static void m15(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, Object> x = j.info;
    }
    public static void m16(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Object x = j.info;
    }
    public static void m17(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        String x = j.info.get(null);
    }
    public static void m18(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Set<String> x = j.info.keySet();
    }
    public static void m19(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<String> x = j.info.values();
    }
    public static void m20(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, String> x = new Map<String, String>(j.info);
    }
    public static void m21(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        new Map<String, String>().putAll(j.info);
    }
    public static void m22(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, String> x = (Map<String, String>) j.info;
    }
    public static void m23(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        for (String x : j.info.keySet()) {}
    }
    public static void m24(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, String> x = j.info.clone();
    }
    public static void m25(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        j.info.put(null, 'a');
    }
    public static void m26(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        takesString(j.info);
    }
    public static void m27(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, String> x = true ? j.info : null;
    }
}
