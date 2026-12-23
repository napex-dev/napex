// A user class that implements System.FinalizerContext, and a finalizer that throws after its job failed (follows tests/Tst_Finalizer).
@IsTest
private class Tst_FinalizerContextAndFailures {
    static List<String> log = new List<String>();

    class MyCtx implements FinalizerContext {
        public Id getAsyncApexJobId() { return null; }
        public Exception getException() { return new DmlException('mine'); }
        public String getRequestId() { return 'req-1'; }
        public ParentJobResult getResult() { return ParentJobResult.UNHANDLED_EXCEPTION; }
    }

    class Fin implements Finalizer {
        public void execute(FinalizerContext ctx) {
            log.add(ctx.getResult() + ' ' + ctx.getException().getMessage() + ' ' + ctx.getRequestId() + ' ' + ctx.getAsyncApexJobId());
        }
    }

    class Boom implements Queueable {
        public void execute(QueueableContext ctx) {
            System.attachFinalizer(new FinBoom());
            log.add('job');
            Integer x = 1 / 0;
        }
    }

    class FinBoom implements Finalizer {
        public void execute(FinalizerContext ctx) {
            log.add('fin ' + ctx.getResult() + ' ' + ctx.getException().getTypeName());
            throw new DmlException('finalizer failed');
        }
    }

    @IsTest
    static void userContextPassedToAFinalizer() {
        new Fin().execute(new MyCtx());
        System.assertEquals('UNHANDLED_EXCEPTION mine req-1 null', String.join(log, '|'));
    }

    @IsTest
    static void userContextIsAFinalizerContext() {
        Object o = new MyCtx();
        System.assertEquals('true', String.valueOf(o instanceof FinalizerContext));
    }

    @IsTest
    static void finalizerThrowsAfterJobFailed() {
        Test.startTest();
        System.enqueueJob(new Boom());
        String caught = 'none';
        try {
            Test.stopTest();
        } catch (Exception e) {
            caught = e.getTypeName() + ' ' + e.getMessage();
        }
        System.assertEquals('x', caught + '|' + String.join(log, '|'));
    }
}
