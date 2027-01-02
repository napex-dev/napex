// Run by the trigger Wf_Probe on every event: logs the event with the fields the workflow rules read and write, and what a case asks it to do with `mode`.
public class Wf_Log {
    public static String mode = '';
    public static Integer runs = 0;

    public static void run() {
        runs++; if (mode == 'sizes') { System.debug(runs + ' ' + Trigger.operationType + ' ' + Trigger.size + ' ' + ((Sb_Wf__c) Trigger.new[0]).Name + ' ' + ((Sb_Wf__c) Trigger.new[0]).Note__c); return; }
        System.debug(Trigger.operationType + ' new=' + text(Trigger.new) + ' old=' + text(Trigger.old));
        if (mode == 'before' && Trigger.isBefore && Trigger.isUpdate) for (Sb_Wf__c r : (List<Sb_Wf__c>) Trigger.new) r.Amount__c = 7;
        if (mode == 'throw' && Trigger.isBefore && Trigger.isUpdate) throw new CalloutException('refire refused');
    }

    private static String text(List<SObject> rows) {
        if (rows == null) return 'null';
        List<String> out = new List<String>();
        for (SObject s : rows) {
            Sb_Wf__c r = (Sb_Wf__c) s;
            out.add(r.Code__c + '/' + r.Note__c + '/' + r.Amount__c + '/' + r.Mode__c + '/' + r.Done__c);
        }
        return '(' + String.join(out, ', ') + ')';
    }
}
