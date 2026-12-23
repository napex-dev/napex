// Run by the trigger Trg_Probe on every event. A case picks what it does with `mode`.
public class Trg_Handler {
    public class TrgException extends Exception {}

    public static String mode = '';
    public static Integer runs = 0;
    /** The records of each event's Trigger.new, in order. */
    public static List<List<Sb_Trig__c>> seen = new List<List<Sb_Trig__c>>();

    public static void run() {
        runs++;
        List<Sb_Trig__c> rows = Trigger.isDelete ? (List<Sb_Trig__c>) Trigger.old : (List<Sb_Trig__c>) Trigger.new;
        if (Trigger.new != null) seen.add((List<Sb_Trig__c>) Trigger.new);
        System.debug(Trigger.operationType + ' new=' + rowsText((List<Sb_Trig__c>) Trigger.new) + ' old=' + rowsText((List<Sb_Trig__c>) Trigger.old) + ' newMap=' + mapText(Trigger.newMap) + ' oldMap=' + mapText(Trigger.oldMap)); if (mode == 'tag' && Trigger.isBefore && !Trigger.isDelete) for (Sb_Trig__c r : rows) System.debug(Trigger.operationType + ' trigger sees Tag ' + r.Tag__c);
        switch on Trigger.operationType {
            when BEFORE_INSERT {
                if (mode == 'fill') for (Sb_Trig__c r : rows) if (r.Code__c == null) r.Code__c = 'FILLED';
                if (mode == 'note') for (Sb_Trig__c r : rows) r.Note__c = 'set before insert';
                if (mode == 'throw') throw new TrgException('boom');
                if (mode == 'npe') {
                    String s;
                    s.length();
                }
            }
            when AFTER_INSERT {
                if (mode == 'writeAfter') rows[0].Note__c = 'too late';
                if (mode == 'child') {
                    List<Sb_Parent__c> parents = new List<Sb_Parent__c>();
                    for (Sb_Trig__c r : rows) parents.add(new Sb_Parent__c(Name = 'from ' + r.Code__c));
                    insert parents;
                }
                if (mode == 'recurse' && runs < 4) insert new Sb_Trig__c(Code__c = 'R' + runs); if (mode == 'deep' && runs < 120) insert new Sb_Trig__c(Code__c = 'D' + runs);
            }
            when BEFORE_UPDATE {
                if (mode == 'note') for (Sb_Trig__c r : rows) r.Note__c = 'set before update';
            }
        }
        if (mode == 'flags') {
            System.debug('before=' + Trigger.isBefore + ' after=' + Trigger.isAfter + ' insert=' + Trigger.isInsert + ' update=' + Trigger.isUpdate + ' delete=' + Trigger.isDelete + ' executing=' + Trigger.isExecuting + ' size=' + Trigger.size);
        }
        // Rows with a negative Count__c are refused: before the save in mode 'reject', after it in 'rejectAfter'.
        if ((mode == 'reject' && Trigger.isBefore) || (mode == 'rejectAfter' && Trigger.isAfter)) {
            for (Sb_Trig__c r : rows) if (r.Count__c != null && r.Count__c < 0) r.addError('Count must not be negative');
        }
        if (mode.startsWith('rule') && Trigger.isAfter && Trigger.isInsert) Trg_RuleDml.run(mode, rows[0].Code__c);
        if (mode == 'undelete') {
            System.debug('undelete flags: undelete=' + Trigger.isUndelete + ' after=' + Trigger.isAfter + ' before=' + Trigger.isBefore + ' insert=' + Trigger.isInsert + ' delete=' + Trigger.isDelete + ' size=' + Trigger.size + ' newMap=' + mapText(Trigger.newMap) + ' old=' + (Trigger.old == null));
        }
    }

    public static String rowsText(List<Sb_Trig__c> rows) {
        if (rows == null) return 'null';
        List<String> out = new List<String>();
        for (Sb_Trig__c r : rows) out.add(r.Code__c + '/' + r.Count__c + '/' + r.Note__c + (r.Id == null ? '' : '/id'));
        return '(' + String.join(out, ', ') + ')';
    }

    public static String mapText(Map<Id, SObject> m) {
        if (m == null) return 'null';
        List<String> out = new List<String>();
        for (Id key : m.keySet()) out.add(((Sb_Trig__c) m.get(key)).Code__c + (key == m.get(key).Id ? '' : '!'));
        out.sort();
        return '{' + String.join(out, ', ') + '}';
    }
}
