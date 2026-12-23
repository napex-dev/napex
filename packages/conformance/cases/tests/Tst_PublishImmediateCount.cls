// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_PublishImmediateCount {
    @IsTest
    static void immediateEvent() {
        List<String> out = new List<String>();
        out.add('start ' + Limits.getPublishImmediateDml() + '/' + Limits.getLimitPublishImmediateDml());
        Database.SaveResult r = EventBus.publish(new Sb_Imm__e(Note__c = 'one'));
        out.add('one ' + Limits.getPublishImmediateDml() + ' ' + r.isSuccess());
        List<Database.SaveResult> rs = EventBus.publish(new List<Sb_Imm__e>{ new Sb_Imm__e(Note__c = 'a'), new Sb_Imm__e(Note__c = 'b') });
        out.add('list ' + Limits.getPublishImmediateDml() + ' ' + rs.size());
        List<Database.SaveResult> empty = EventBus.publish(new List<Sb_Imm__e>());
        out.add('empty ' + Limits.getPublishImmediateDml() + ' ' + empty.size());
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void afterCommitEvent() {
        Database.SaveResult r = EventBus.publish(new Sb_Event__e(Note__c = 'x'));
        Assert.fail('after commit ' + Limits.getPublishImmediateDml() + ' ' + r.isSuccess() + ' dml ' + Limits.getDmlStatements() + ' rows ' + Limits.getDmlRows());
    }

    @IsTest
    static void immediateEventDmlCounters() {
        Integer before = Limits.getDmlStatements();
        Integer rowsBefore = Limits.getDmlRows();
        EventBus.publish(new Sb_Imm__e(Note__c = 'one'));
        Assert.fail('counters ' + (Limits.getDmlStatements() - before) + ' ' + (Limits.getDmlRows() - rowsBefore) + ' ' + Limits.getPublishImmediateDml());
    }

    @IsTest
    static void viaInsert() {
        insert new Sb_Imm__e(Note__c = 'ins');
        Assert.fail('insert ' + Limits.getPublishImmediateDml());
    }
}
