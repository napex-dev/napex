// What Apex reads in a test from an interview that fails with no fault path: a failed save (flow Sb_Fault_Auto) and an Apex action that throws (flow Sb_Act_Fail).
@IsTest
private class Tst_FlowInterviewFault {
    static void report(Flow.Interview interview) {
        String outcome = 'started';
        try {
            interview.start();
        } catch (Exception e) {
            outcome = e.getTypeName() + ' [' + e.getMessage().replaceAll('Error ID: [0-9-]+ \\(-?[0-9]+\\)', 'Error ID: X') + ']';
        }
        Assert.fail(outcome);
    }

    @IsTest
    static void failedSave() {
        report(Flow.Interview.createInterview('Sb_Fault_Auto', new Map<String, Object>{ 'vMode' => 'unhandled' }));
    }

    @IsTest
    static void failedAction() {
        report(Flow.Interview.createInterview('Sb_Act_Fail', new Map<String, Object>{ 'vIn' => 'x' }));
    }
}
