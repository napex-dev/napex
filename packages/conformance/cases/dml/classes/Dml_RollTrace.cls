// Run by the triggers Dml_RollTop, Dml_Roll and Dml_RollKid: one debug line per event with the roll-up values before and after,
// so a case shows which saves a child's change gives its parent and grandparent. A case picks what the Sb_Roll__c trigger does with `mode`.
public class Dml_RollTrace {
    public class RollException extends Exception {}

    public static String mode = '';
    /** No debug lines while a case sets up or cleans up. */
    public static Boolean mute = false;

    public static void top() {
        if (mute) return;
        List<String> out = new List<String>();
        for (Sb_RollTop__c r : (List<Sb_RollTop__c>) (Trigger.isDelete ? Trigger.old : Trigger.new)) {
            Sb_RollTop__c old = Trigger.isUpdate ? (Sb_RollTop__c) Trigger.oldMap.get(r.Id) : null;
            out.add(r.Name + ' total ' + (old == null ? '-' : String.valueOf(old.Total__c)) + '>' + r.Total__c + ' rolls ' + (old == null ? '-' : String.valueOf(old.Rolls__c)) + '>' + r.Rolls__c);
        }
        System.debug('TOP ' + Trigger.operationType + ' (' + String.join(out, ', ') + ')');
    }

    public static void roll() {
        List<Sb_Roll__c> rows = (List<Sb_Roll__c>) (Trigger.isDelete ? Trigger.old : Trigger.new);
        if (!mute) {
            List<String> out = new List<String>();
            for (Sb_Roll__c r : rows) {
                Sb_Roll__c old = Trigger.isUpdate ? (Sb_Roll__c) Trigger.oldMap.get(r.Id) : null;
                out.add(r.Name + ' sum ' + (old == null ? '-' : String.valueOf(old.Sum__c)) + '>' + r.Sum__c + ' kids ' + (old == null ? '-' : String.valueOf(old.Kids__c)) + '>' + r.Kids__c + ' big ' + (old == null ? '-' : String.valueOf(old.BigKids__c)) + '>' + r.BigKids__c);
            }
            System.debug('ROLL ' + Trigger.operationType + ' (' + String.join(out, ', ') + ')');
        }
        if (!Trigger.isUpdate) return;
        // A roll whose sum reaches 13 is refused: by addError before or after the save, or by an exception.
        for (Sb_Roll__c r : rows) {
            if (r.Sum__c != 13) continue;
            if (mode == 'reject' && Trigger.isBefore) r.addError('Thirteen is refused.');
            if (mode == 'rejectField' && Trigger.isBefore) r.Note__c.addError('Thirteen is refused on the note.');
            if (mode == 'rejectAfter' && Trigger.isAfter) r.addError('Thirteen is refused after the save.');
            if (mode == 'throw' && Trigger.isBefore) throw new RollException('thirteen');
        }
        if (mode == 'note' && Trigger.isBefore) for (Sb_Roll__c r : rows) r.Note__c = 'sum ' + r.Sum__c;
    }

    public static void kid() {
        if (mute) return;
        List<String> out = new List<String>();
        for (Sb_RollKid__c k : (List<Sb_RollKid__c>) (Trigger.isDelete ? Trigger.old : Trigger.new)) out.add(String.valueOf(k.Amount__c));
        System.debug('KID ' + Trigger.operationType + ' (' + String.join(out, ', ') + ')');
    }
}
