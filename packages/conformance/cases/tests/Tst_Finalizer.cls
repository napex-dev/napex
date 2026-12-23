@IsTest
private class Tst_Finalizer {
    static List<String> log = new List<String>();

    class Ok implements Queueable {
        public void execute(QueueableContext ctx) {
            log.add('job');
            System.attachFinalizer(new Fin('fin'));
        }
    }

    class Boom implements Queueable {
        public void execute(QueueableContext ctx) {
            System.attachFinalizer(new Fin('fin'));
            log.add('job');
            insert new Account(Name = 'before boom');
            Integer x = 1 / 0;
        }
    }

    class Fin implements Finalizer {
        String name;
        Fin(String name) { this.name = name; }
        public void execute(FinalizerContext ctx) {
            String ex = ctx.getException() == null ? 'null' : ctx.getException().getTypeName() + ' ' + ctx.getException().getMessage();
            log.add(name + ' ' + ctx.getResult() + ' ' + ex + ' job ' + (ctx.getAsyncApexJobId() != null) + ' req ' + (ctx.getRequestId() != null)
                + ' isQueueable ' + System.isQueueable() + ' count ' + [SELECT COUNT() FROM Account WHERE Name = 'before boom']);
        }
    }

    class Two implements Queueable {
        public void execute(QueueableContext ctx) {
            System.attachFinalizer(new Fin('one'));
            System.attachFinalizer(new Fin('two'));
        }
    }

    class NullFin implements Queueable {
        public void execute(QueueableContext ctx) {
            System.attachFinalizer(null);
        }
    }

    class Enq implements Finalizer {
        public void execute(FinalizerContext ctx) {
            log.add('enq');
            System.enqueueJob(new Ok());
        }
    }

    class WithEnq implements Queueable {
        public void execute(QueueableContext ctx) {
            System.attachFinalizer(new Enq());
        }
    }

    class FinBoom implements Finalizer {
        public void execute(FinalizerContext ctx) {
            log.add('finboom');
            Integer x = 1 / 0;
        }
    }

    class WithFinBoom implements Queueable {
        public void execute(QueueableContext ctx) {
            System.attachFinalizer(new FinBoom());
        }
    }

    class Depth implements Queueable {
        public void execute(QueueableContext ctx) {
            log.add('depth ' + AsyncInfo.getCurrentQueueableStackDepth() + ' max ' + AsyncInfo.getMaximumQueueableStackDepth() + ' has ' + AsyncInfo.hasMaxStackDepth());
        }
    }

    @IsTest
    static void finalizerAfterSuccess() {
        Test.startTest();
        System.enqueueJob(new Ok());
        System.assertEquals(0, log.size(), 'not yet');
        Test.stopTest();
        System.assertEquals('job|fin SUCCESS null job true req true isQueueable false count 0', String.join(log, '|'));
    }

    @IsTest
    static void finalizerAfterFailure() {
        Test.startTest();
        System.enqueueJob(new Boom());
        Test.stopTest();
    }

    @IsTest
    static void failureCaught() {
        String caught = 'none';
        Test.startTest();
        System.enqueueJob(new Boom());
        try {
            Test.stopTest();
        } catch (Exception e) {
            caught = e.getTypeName() + ' ' + e.getMessage();
        }
        System.assertEquals('System.MathException Divide by 0|job|fin UNHANDLED_EXCEPTION System.MathException Divide by 0 job true req true isQueueable false count 1|1', caught + '|' + String.join(log, '|') + '|' + [SELECT COUNT() FROM Account WHERE Name = 'before boom']);
    }

    @IsTest
    static void twoFinalizers() {
        Test.startTest();
        System.enqueueJob(new Two());
        Test.stopTest();
    }

    @IsTest
    static void nullFinalizer() {
        Test.startTest();
        System.enqueueJob(new NullFin());
        Test.stopTest();
    }

    @IsTest
    static void attachOutsideJob() {
        System.attachFinalizer(new Fin('x'));
    }

    @IsTest
    static void finalizerEnqueues() {
        Test.startTest();
        System.enqueueJob(new WithEnq());
        Test.stopTest();
        System.assertEquals('enq|job|fin SUCCESS null job true req true isQueueable false count 0', String.join(log, '|'));
    }

    @IsTest
    static void finalizerThrows() {
        Test.startTest();
        System.enqueueJob(new WithFinBoom());
        String caught = 'none';
        try {
            Test.stopTest();
        } catch (Exception e) {
            caught = e.getTypeName() + ' ' + e.getMessage();
        }
        System.assertEquals('System.MathException Divide by 0|finboom', caught + '|' + String.join(log, '|'));
    }

    @IsTest
    static void stackDepthInJob() {
        Test.startTest();
        System.enqueueJob(new Depth());
        Test.stopTest();
        System.assertEquals('depth 1 max null has false', String.join(log, '|'));
    }

    @IsTest
    static void stackDepthOutside() {
        AsyncInfo.getCurrentQueueableStackDepth();
    }

    @IsTest
    static void enqueueWithOptions() {
        AsyncOptions o = new AsyncOptions();
        o.MaximumQueueableStackDepth = 5;
        o.MinimumQueueableDelayInMinutes = 3;
        Test.startTest();
        Id id = System.enqueueJob(new Ok(), o);
        System.assertEquals('707', String.valueOf(id).left(3));
        System.assertEquals('5 3 null 1', o.MaximumQueueableStackDepth + ' ' + o.MinimumQueueableDelayInMinutes + ' ' + o.DuplicateSignature + ' ' + Limits.getQueueableJobs());
        Test.stopTest();
    }

    @IsTest
    static void enqueueWithDelay() {
        Test.startTest();
        Id id = System.enqueueJob(new Ok(), 2);
        System.assertEquals('707', String.valueOf(id).left(3));
        Test.stopTest();
        System.assertEquals('job|fin SUCCESS null job true req true isQueueable false count 0', String.join(log, '|'));
    }

    @IsTest
    static void enqueueDelayTooLong() {
        System.enqueueJob(new Ok(), 11);
    }

    @IsTest
    static void enqueueDelayNegative() {
        System.enqueueJob(new Ok(), -1);
    }

    @IsTest
    static void duplicateSignature() {
        System.QueueableDuplicateSignature sig = new System.QueueableDuplicateSignature.Builder().addString('a').addInteger(1).build();
        AsyncOptions o = new AsyncOptions();
        o.DuplicateSignature = sig;
        Test.startTest();
        Id first = System.enqueueJob(new Ok(), o);
        String second = 'none';
        try {
            System.enqueueJob(new Ok(), o);
        } catch (Exception e) {
            second = e.getTypeName() + ' ' + e.getMessage();
        }
        System.assertEquals('System.DuplicateMessageException Attempt to enqueue job with duplicate queueable signature 2', second + ' ' + Limits.getQueueableJobs());
        Test.stopTest();
    }

    @IsTest
    static void limitQueueable() {
        System.assertEquals('50', '' + Limits.getLimitQueueableJobs());
    }

    @IsTest
    static void requestId() {
        System.assertEquals('true RUNTEST_SYNC', '' + (Request.getCurrent().getRequestId() != null) + ' ' + Request.getCurrent().getQuiddity());
    }

    static String describeJob(Id id) {
        List<AsyncApexJob> rows = [SELECT Id, Status, JobType, ApexClass.Name, ApexClassId, MethodName, NumberOfErrors, JobItemsProcessed, TotalJobItems, ParentJobId, ExtendedStatus, CreatedDate, CompletedDate FROM AsyncApexJob WHERE Id = :id];
        if (rows.isEmpty()) return 'none';
        AsyncApexJob j = rows[0];
        return j.Status + ' ' + j.JobType + ' ' + j.ApexClass.Name + ' ' + (j.ApexClassId != null) + ' ' + j.MethodName + ' ' + j.NumberOfErrors + ' ' + j.JobItemsProcessed + '/' + j.TotalJobItems + ' ' + j.ParentJobId + ' ' + j.ExtendedStatus + ' created ' + (j.CreatedDate != null) + ' completed ' + (j.CompletedDate != null);
    }

    @IsTest
    static void asyncApexJob() {
        Test.startTest();
        Id id = System.enqueueJob(new Ok());
        String b = describeJob(id);
        Test.stopTest();
        System.assertEquals('Queued Queueable Tst_Finalizer true null 0 0/0 null null created true completed false|Completed Queueable Tst_Finalizer true null 0 0/0 null null created true completed true', b + '|' + describeJob(id));
    }

    class SelfJob implements Queueable {
        public void execute(QueueableContext ctx) {
            log.add('in job ' + describeJob(ctx.getJobId()));
            System.attachFinalizer(new SelfFin(ctx.getJobId()));
        }
    }

    class SelfFin implements Finalizer {
        Id jobId;
        SelfFin(Id jobId) { this.jobId = jobId; }
        public void execute(FinalizerContext ctx) {
            log.add('in fin ' + describeJob(jobId));
        }
    }

    @IsTest
    static void asyncApexJobInsideJobAndFinalizer() {
        Test.startTest();
        System.enqueueJob(new SelfJob());
        Test.stopTest();
        System.assertEquals('in job Processing Queueable Tst_Finalizer true null 0 0/0 null null created true completed false|in fin Completed Queueable Tst_Finalizer true null 0 0/0 null null created true completed true', String.join(log, '|'));
    }

    class FailSelfJob implements Queueable {
        public void execute(QueueableContext ctx) {
            System.attachFinalizer(new SelfFin(ctx.getJobId()));
            Integer x = 1 / 0;
        }
    }

    class BareBoom implements Queueable {
        public void execute(QueueableContext ctx) {
            Integer x = 1 / 0;
        }
    }

    @IsTest
    static void asyncApexJobAfterFailure() {
        Test.startTest();
        Id id = System.enqueueJob(new FailSelfJob());
        try {
            Test.stopTest();
        } catch (Exception e) {
            log.add('caught');
        }
        System.assertEquals('in fin Processing Queueable Tst_Finalizer true null 0 0/0 null null created true completed false|caught|Processing Queueable Tst_Finalizer true null 0 0/0 null null created true completed false', String.join(log, '|') + '|' + describeJob(id));
    }

    @IsTest
    static void asyncApexJobAfterFailureWithoutFinalizer() {
        Test.startTest();
        Id id = System.enqueueJob(new BareBoom());
        try {
            Test.stopTest();
        } catch (Exception e) {
            log.add('caught');
        }
        System.assertEquals('caught|Processing Queueable Tst_Finalizer true null 0 0/0 null null created true completed false', String.join(log, '|') + '|' + describeJob(id));
    }

    static String depthInfo() {
        return AsyncInfo.getCurrentQueueableStackDepth() + '/' + AsyncInfo.getMaximumQueueableStackDepth() + '/' + AsyncInfo.hasMaxStackDepth();
    }

    class DepthFin implements Finalizer {
        public void execute(FinalizerContext ctx) {
            log.add('fin depth ' + depthInfo());
        }
    }

    class DepthJob implements Queueable {
        public void execute(QueueableContext ctx) {
            log.add('job depth ' + depthInfo());
            System.attachFinalizer(new DepthFin());
        }
    }

    @IsTest
    static void depthInFinalizerAndJob() {
        Test.startTest();
        System.enqueueJob(new DepthJob());
        Test.stopTest();
        System.assertEquals('job depth 1/null/false|fin depth 1/null/false', String.join(log, '|'));
    }

    @IsTest
    static void depthWithMaximumOption() {
        AsyncOptions o = new AsyncOptions();
        o.MaximumQueueableStackDepth = 3;
        Test.startTest();
        System.enqueueJob(new DepthJob(), o);
        Test.stopTest();
        System.assertEquals('job depth 1/3/true|fin depth 1/3/true', String.join(log, '|'));
    }

    @IsTest
    static void depthWithMaximumOne() {
        AsyncOptions o = new AsyncOptions();
        o.MaximumQueueableStackDepth = 1;
        Test.startTest();
        System.enqueueJob(new DepthJob(), o);
        Test.stopTest();
        System.assertEquals('job depth 1/1/true|fin depth 1/1/true', String.join(log, '|'));
    }

    @IsTest
    static void maximumDepthOutside() {
        AsyncInfo.getMaximumQueueableStackDepth();
    }

    @IsTest
    static void hasMaxDepthOutside() {
        AsyncInfo.hasMaxStackDepth();
    }

    class ChainOptions implements Queueable {
        public void execute(QueueableContext ctx) {
            AsyncOptions o = new AsyncOptions();
            o.MaximumQueueableStackDepth = 5;
            log.add('enqueued ' + (System.enqueueJob(new Ok(), o) != null));
        }
    }

    class ChainDelay implements Queueable {
        public void execute(QueueableContext ctx) {
            log.add('enqueued ' + (System.enqueueJob(new Ok(), 1) != null));
        }
    }

    @IsTest
    static void chainedWithOptions() {
        Test.startTest();
        System.enqueueJob(new ChainOptions());
        Test.stopTest();
        System.assertEquals('enqueued true|job|fin SUCCESS null job true req true isQueueable false count 0', String.join(log, '|'));
    }

    @IsTest
    static void chainedWithDelay() {
        Test.startTest();
        System.enqueueJob(new ChainDelay());
        Test.stopTest();
    }

    @IsTest
    static void nullOptions() {
        System.enqueueJob(new Ok(), (AsyncOptions) null);
    }

    @IsTest
    static void maximumDepthZero() {
        AsyncOptions o = new AsyncOptions();
        o.MaximumQueueableStackDepth = 0;
        System.enqueueJob(new Ok(), o);
    }

    @IsTest
    static void delayOptionTooLong() {
        AsyncOptions o = new AsyncOptions();
        o.MinimumQueueableDelayInMinutes = 11;
        System.enqueueJob(new Ok(), o);
    }

    @IsTest
    static void signatureOrderAndClass() {
        AsyncOptions a = new AsyncOptions();
        a.DuplicateSignature = new System.QueueableDuplicateSignature.Builder().addString('a').addInteger(1).build();
        AsyncOptions b = new AsyncOptions();
        b.DuplicateSignature = new System.QueueableDuplicateSignature.Builder().addInteger(1).addString('a').build();
        AsyncOptions c = new AsyncOptions();
        c.DuplicateSignature = new System.QueueableDuplicateSignature.Builder().addString('a').addInteger(1).build();
        Test.startTest();
        System.enqueueJob(new Ok(), a);
        List<String> r = new List<String>();
        for (AsyncOptions o : new List<AsyncOptions>{ b, c }) {
            try {
                System.enqueueJob(new Ok(), o);
                r.add('ok');
            } catch (Exception e) {
                r.add(e.getTypeName());
            }
        }
        try {
            System.enqueueJob(new Boom(), c);
            r.add('ok');
        } catch (Exception e) {
            r.add(e.getTypeName());
        }
        System.assertEquals('ok,System.DuplicateMessageException,System.DuplicateMessageException 4', String.join(r, ',') + ' ' + Limits.getQueueableJobs());
    }

    @IsTest
    static void signatureWithId() {
        Account acc = new Account(Name = 'sig');
        insert acc;
        System.QueueableDuplicateSignature s = new System.QueueableDuplicateSignature.Builder().addId(acc.Id).addString('x').build();
        System.assertEquals('true', '' + (s != null));
    }

    @IsTest
    static void signatureEmpty() {
        new System.QueueableDuplicateSignature.Builder().build();
    }

    @IsTest
    static void quiddityOutsideAndInside() {
        System.assertEquals('RUNTEST_SYNC true', '' + Request.getCurrent().getQuiddity() + ' ' + (Request.getCurrent().getRequestId() == Request.getCurrent().getRequestId()));
    }

    static String outerRequest;

    class ReqFin implements Finalizer {
        public void execute(FinalizerContext ctx) {
            log.add('fin ' + Request.getCurrent().getQuiddity() + ' same ' + (Request.getCurrent().getRequestId() == outerRequest) + ' ctx same ' + (ctx.getRequestId() == outerRequest));
        }
    }

    class ReqJob implements Queueable {
        public void execute(QueueableContext ctx) {
            log.add('job ' + Request.getCurrent().getQuiddity() + ' same ' + (Request.getCurrent().getRequestId() == outerRequest));
            System.attachFinalizer(new ReqFin());
        }
    }

    @IsTest
    static void requestInJobs() {
        outerRequest = Request.getCurrent().getRequestId();
        Test.startTest();
        System.enqueueJob(new ReqJob());
        Test.stopTest();
        System.assertEquals('job RUNTEST_SYNC same true|fin RUNTEST_SYNC same true ctx same true', String.join(log, '|'));
    }

    class DepthChain implements Queueable {
        Integer childMax;
        DepthChain(Integer childMax) { this.childMax = childMax; }
        public void execute(QueueableContext ctx) {
            log.add('parent ' + depthInfo());
            AsyncOptions o = new AsyncOptions();
            o.MaximumQueueableStackDepth = childMax;
            try {
                System.enqueueJob(new DepthJob(), o);
            } catch (Exception e) {
                log.add(e.getTypeName() + ' ' + e.getMessage());
            }
        }
    }

    @IsTest
    static void depthOfChainedJob() {
        AsyncOptions o = new AsyncOptions();
        o.MaximumQueueableStackDepth = 5;
        Test.startTest();
        System.enqueueJob(new DepthChain(5), o);
        Test.stopTest();
        System.assertEquals('parent 1/5/true|System.AsyncException Cannot reset Maximum Queueable Stack Depth in a queueable', String.join(log, '|'));
    }

    @IsTest
    static void chainedJobAtMaximum() {
        AsyncOptions o = new AsyncOptions();
        o.MaximumQueueableStackDepth = 1;
        Test.startTest();
        System.enqueueJob(new DepthChain(5), o);
        Test.stopTest();
        System.assertEquals('parent 1/1/true|System.AsyncException Cannot reset Maximum Queueable Stack Depth in a queueable', String.join(log, '|'));
    }

    class EnqDepthFin implements Finalizer {
        public void execute(FinalizerContext ctx) {
            log.add('fin ' + depthInfo());
            System.enqueueJob(new DepthJob());
        }
    }

    class EnqDepthJob implements Queueable {
        public void execute(QueueableContext ctx) {
            System.attachFinalizer(new EnqDepthFin());
        }
    }

    @IsTest
    static void depthOfJobFromFinalizer() {
        Test.startTest();
        System.enqueueJob(new EnqDepthJob());
        Test.stopTest();
        System.assertEquals('fin 1/null/false|job depth 1/null/false|fin depth 1/null/false', String.join(log, '|'));
    }

    @IsTest
    static void depthOfChainedFromPlainJob() {
        Test.startTest();
        System.enqueueJob(new DepthChain(5));
        Test.stopTest();
        System.assertEquals('parent 1/null/false|job depth 2/5/true|fin depth 2/5/true', String.join(log, '|'));
    }

    class MaxJob implements Queueable {
        Integer mode;
        MaxJob(Integer mode) { this.mode = mode; }
        public void execute(QueueableContext ctx) {
            log.add('limit ' + Limits.getQueueableJobs() + '/' + Limits.getLimitQueueableJobs());
            try {
                AsyncOptions o = new AsyncOptions();
                if (mode == 0) { o.MinimumQueueableDelayInMinutes = 1; System.enqueueJob(new DepthJob(), o); }
                if (mode == 1) { System.enqueueJob(new DepthJob(), 1); }
                if (mode == 2) { System.enqueueJob(new DepthJob(), o); }
                if (mode == 3) { System.enqueueJob(new DepthJob()); }
                log.add('enqueued ' + mode + ' ' + Limits.getQueueableJobs());
            } catch (Exception e) {
                log.add(mode + ' ' + e.getTypeName() + ' ' + e.getMessage());
            }
        }
    }

    static void runMax(Integer mode, Integer max, String expected) {
        AsyncOptions o = new AsyncOptions();
        o.MaximumQueueableStackDepth = max;
        Test.startTest();
        System.enqueueJob(new MaxJob(mode), o);
        Test.stopTest();
        System.assertEquals(expected, String.join(log, '|'));
    }

    @IsTest static void maxJobDelayOption() { runMax(0, 4, 'limit 0/1|enqueued 0 1|job depth 2/4/true|fin depth 2/4/true'); }
    @IsTest static void maxJobDelayArgument() { runMax(1, 4, 'limit 0/1|enqueued 1 1|job depth 2/4/true|fin depth 2/4/true'); }
    @IsTest static void maxJobEmptyOptions() { runMax(2, 4, 'limit 0/1|enqueued 2 1|job depth 2/4/true|fin depth 2/4/true'); }

    class TwoEnqueues implements Queueable {
        public void execute(QueueableContext ctx) {
            AsyncOptions o = new AsyncOptions();
            o.MaximumQueueableStackDepth = 5;
            System.enqueueJob(new Ok(), o);
            System.enqueueJob(new Ok(), o);
        }
    }

    @IsTest
    static void twoEnqueuesInAJob() {
        Test.startTest();
        System.enqueueJob(new TwoEnqueues());
        Test.stopTest();
    }

    @IsTest static void maxJobPlainEnqueueRoom() { runMax(3, 2, 'limit 0/1|enqueued 3 1|job depth 2/2/true|fin depth 2/2/true'); }
    @IsTest static void maxJobPlainEnqueueAtMaximum() { runMax(3, 1, 'limit 0/1|3 System.AsyncException Maximum stack depth has been reached.'); }
    @IsTest static void maxJobDelayAtMaximum() { runMax(1, 1, 'limit 0/1|1 System.AsyncException Maximum stack depth has been reached.'); }

    @IsTest
    static void plainJobEmptyOptions() {
        Test.startTest();
        System.enqueueJob(new MaxJob(2));
        Test.stopTest();
        System.assertEquals('limit 0/1|2 System.AsyncException Maximum stack depth has been reached.', String.join(log, '|'));
    }

    @IsTest
    static void plainJobDelayOption() {
        Test.startTest();
        System.enqueueJob(new MaxJob(0));
        Test.stopTest();
        System.assertEquals('limit 0/1|0 System.AsyncException Maximum stack depth has been reached.', String.join(log, '|'));
    }

    class FinEnq implements Finalizer {
        Integer mode;
        FinEnq(Integer mode) { this.mode = mode; }
        public void execute(FinalizerContext ctx) {
            try {
                AsyncOptions o = new AsyncOptions();
                o.MaximumQueueableStackDepth = 3;
                if (mode == 0) { System.enqueueJob(new DepthJob(), 2); }
                if (mode == 1) { System.enqueueJob(new DepthJob(), o); }
                if (mode == 2) { System.enqueueJob(new DepthJob()); }
                log.add('enqueued ' + mode);
            } catch (Exception e) {
                log.add(mode + ' ' + e.getTypeName() + ' ' + e.getMessage());
            }
        }
    }

    class FinEnqJob implements Queueable {
        Integer mode;
        FinEnqJob(Integer mode) { this.mode = mode; }
        public void execute(QueueableContext ctx) {
            System.attachFinalizer(new FinEnq(mode));
        }
    }

    static void runFinEnq(Integer mode, Integer max, String expected) {
        AsyncOptions o = new AsyncOptions();
        o.MaximumQueueableStackDepth = max;
        Test.startTest();
        if (max == null) System.enqueueJob(new FinEnqJob(mode)); else System.enqueueJob(new FinEnqJob(mode), o);
        Test.stopTest();
        System.assertEquals(expected, String.join(log, '|'));
    }

    @IsTest static void finalizerEnqueuesWithDelay() { runFinEnq(0, null, 'enqueued 0|job depth 1/null/false|fin depth 1/null/false'); }
    @IsTest static void finalizerEnqueuesWithOptions() { runFinEnq(1, null, 'enqueued 1|job depth 1/3/true|fin depth 1/3/true'); }
    @IsTest static void finalizerEnqueuesAfterMaxJob() { runFinEnq(2, 4, 'enqueued 2|job depth 1/null/false|fin depth 1/null/false'); }
    @IsTest static void finalizerEnqueuesWithDelayAfterMaxJob() { runFinEnq(0, 4, 'enqueued 0|job depth 1/null/false|fin depth 1/null/false'); }
    @IsTest static void finalizerEnqueuesWithOptionsAfterMaxJob() { runFinEnq(1, 4, 'enqueued 1|job depth 1/3/true|fin depth 1/3/true'); }

    class LimitFin implements Finalizer {
        Integer n;
        LimitFin(Integer n) { this.n = n; }
        public void execute(FinalizerContext ctx) {
            log.add('fin limit ' + Limits.getQueueableJobs() + '/' + Limits.getLimitQueueableJobs());
            for (Integer i = 0; i < n; i++) {
                System.enqueueJob(new Ok());
                log.add('enqueued ' + Limits.getQueueableJobs());
            }
        }
    }

    class LimitFinJob implements Queueable {
        Integer n;
        LimitFinJob(Integer n) { this.n = n; }
        public void execute(QueueableContext ctx) {
            log.add('job limit ' + Limits.getQueueableJobs());
            System.attachFinalizer(new LimitFin(n));
        }
    }

    @IsTest
    static void limitsInFinalizer() {
        Test.startTest();
        System.enqueueJob(new LimitFinJob(1), new AsyncOptions());
        Test.stopTest();
        System.assertEquals('job limit 0|fin limit 0/1|enqueued 1|job|fin SUCCESS null job true req true isQueueable false count 0', String.join(log, '|'));
    }

    @IsTest
    static void twoEnqueuesInAFinalizer() {
        Test.startTest();
        System.enqueueJob(new LimitFinJob(2), new AsyncOptions());
        Test.stopTest();
    }
}
