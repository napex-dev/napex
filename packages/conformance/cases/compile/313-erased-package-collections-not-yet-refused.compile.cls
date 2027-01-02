// erased package collections not yet refused: a collection of a managed package is taken where another type is wanted. The signatures name it without its type arguments, so Napex cannot print the type the org names, and lets through what only the elements refuse.
public class Sb_ErasedNoCron {
    public static void m0(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Integer x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m1(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        String x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m2(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Boolean x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m3(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        SObject x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m4(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        btcdev.CronBuilder x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m5(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<String> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m6(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<Integer> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m7(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<SObject> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m8(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<List<String>> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m9(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Set<btcdev.CronBuilder> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m10(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Set<String> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m11(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, String> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m12(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, Integer> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m13(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<Integer, String> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m14(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Iterable<Integer> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m15(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Iterator<String> x = new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
}
// next class
public class Sb_ErasedNoFetch {
    public static void m0(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Integer x = s.fetch(0, 1);
    }
    public static void m1(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        String x = s.fetch(0, 1);
    }
    public static void m2(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Boolean x = s.fetch(0, 1);
    }
    public static void m3(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        SObject x = s.fetch(0, 1);
    }
    public static void m4(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        btcdev.CronBuilder x = s.fetch(0, 1);
    }
    public static void m5(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<String> x = s.fetch(0, 1);
    }
    public static void m6(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<Integer> x = s.fetch(0, 1);
    }
    public static void m7(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<SObject> x = s.fetch(0, 1);
    }
    public static void m8(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<List<String>> x = s.fetch(0, 1);
    }
    public static void m9(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Set<btcdev.CronBuilder> x = s.fetch(0, 1);
    }
    public static void m10(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Set<String> x = s.fetch(0, 1);
    }
    public static void m11(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, String> x = s.fetch(0, 1);
    }
    public static void m12(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, Integer> x = s.fetch(0, 1);
    }
    public static void m13(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<Integer, String> x = s.fetch(0, 1);
    }
    public static void m14(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Iterable<Integer> x = s.fetch(0, 1);
    }
    public static void m15(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Iterator<String> x = s.fetch(0, 1);
    }
}
// next class
public class Sb_ErasedNoSkipped {
    public static void m0(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Integer x = r.skipReasonByResultId;
    }
    public static void m1(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        String x = r.skipReasonByResultId;
    }
    public static void m2(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Boolean x = r.skipReasonByResultId;
    }
    public static void m3(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        SObject x = r.skipReasonByResultId;
    }
    public static void m4(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        btcdev.CronBuilder x = r.skipReasonByResultId;
    }
    public static void m5(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<String> x = r.skipReasonByResultId;
    }
    public static void m6(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<Integer> x = r.skipReasonByResultId;
    }
    public static void m7(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<SObject> x = r.skipReasonByResultId;
    }
    public static void m8(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<List<String>> x = r.skipReasonByResultId;
    }
    public static void m9(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Set<btcdev.CronBuilder> x = r.skipReasonByResultId;
    }
    public static void m10(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Set<String> x = r.skipReasonByResultId;
    }
    public static void m11(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, String> x = r.skipReasonByResultId;
    }
    public static void m12(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<String, Integer> x = r.skipReasonByResultId;
    }
    public static void m13(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Map<Integer, String> x = r.skipReasonByResultId;
    }
    public static void m14(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Iterable<Integer> x = r.skipReasonByResultId;
    }
    public static void m15(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Iterator<String> x = r.skipReasonByResultId;
    }
}
// next class
public class Sb_ErasedNoUses {
    private static void takes(List<String> x) {}
    public static void m0(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        for (Integer x : new btcdev.CronBuilder().buildForEveryXMinutes(5)) {}
    }
    public static void m1(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        String x = new btcdev.CronBuilder().buildForEveryXMinutes(5)[0];
    }
    public static void m2(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        String x = new btcdev.CronBuilder().buildForEveryXMinutes(5).get(0);
    }
    public static void m3(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Integer x = r.skipReasonByResultId.get(null);
    }
    public static void m4(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        takes(new btcdev.CronBuilder().buildForEveryXMinutes(5));
    }
    public static void m5(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<String> x = (List<String>) new btcdev.CronBuilder().buildForEveryXMinutes(5);
    }
    public static void m6(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Boolean x = new btcdev.CronBuilder().buildForEveryXMinutes(5) instanceof List<String>;
    }
    public static void m7(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        List<String> x = true ? new btcdev.CronBuilder().buildForEveryXMinutes(5) : null;
    }
    public static void m8(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        new btcdev.CronBuilder().buildForEveryXMinutes(5).add(1);
    }
    public static void m9(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        new btcdev.CronBuilder().buildForEveryXMinutes(5).nope();
    }
    public static void m10(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        new List<String>().addAll(new btcdev.CronBuilder().buildForEveryXMinutes(5));
    }
    public static void m11(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Integer x = new btcdev.CronBuilder().buildForEveryXMinutes(5).size().nope;
    }
    public static void m12(btcdev.SchedulableBuilder b, btcdev.ChunkSource s, btcdev.Async.BatchRecordLoader l, btcdev.Async.RequeueSummary r, btcdev.Async.JobContext j, btcdev.Async.QueueableChainState c) {
        Boolean x = new btcdev.CronBuilder().buildForEveryXMinutes(5) == 1;
    }
}
