// Run by the trigger Evt_Probe on every delivery of Sb_Event__e. A case picks what it does with `mode`.
public class Evt_Log {
    public class EvtException extends Exception {}

    public static String mode = '';
    public static Integer runs = 0;
    /** One entry per trigger event: its context, in delivery order. */
    public static List<String> seen = new List<String>();

    /** CreatedById of each event, in delivery order (mode 'createdBy'). */
    public static List<Id> createdBy = new List<Id>();

    public static void run() {
        runs++;
        List<String> notes = new List<String>();
        for (Sb_Event__e e : (List<Sb_Event__e>) Trigger.new) notes.add(e.Note__c + '/' + e.Count__c);
        seen.add(Trigger.operationType + ' size=' + Trigger.size + ' executing=' + Trigger.isExecuting + ' after=' + Trigger.isAfter + ' insert=' + Trigger.isInsert + ' newMap=' + (Trigger.newMap == null) + ' old=' + (Trigger.old == null) + ' [' + String.join(notes, ',') + ']');
        if (mode == 'fields') {
            List<String> bits = new List<String>();
            for (Sb_Event__e e0 : (List<Sb_Event__e>) Trigger.new) bits.add(e0.ReplayId + ':' + (e0.EventUuid != null) + ':' + (e0.CreatedDate != null) + ':' + (e0.CreatedById != null));
            seen.add('events=' + bits + ' newMapSize=' + Trigger.newMap.size() + ' keys=' + Trigger.newMap.keySet());
        }
        if (mode == 'ids') {
            List<String> bits = new List<String>();
            for (SObject e1 : Trigger.new) {
                String id;
                try { id = '' + e1.Id; } catch (Exception ex) { id = ex.getTypeName() + ': ' + ex.getMessage(); }
                String viaGet;
                try { viaGet = '' + e1.get('Id'); } catch (Exception ex) { viaGet = ex.getTypeName() + ': ' + ex.getMessage(); }
                bits.add('Id=' + id + ' get=' + viaGet + ' replay=' + (e1.get('ReplayId') != null));
            }
            seen.add('ids ' + bits + ' newMapKeysLikeReplay=' + (Trigger.newMap.keySet().size() == Trigger.size));
        }
        if (mode == 'createdBy') for (Sb_Event__e e2 : (List<Sb_Event__e>) Trigger.new) createdBy.add(e2.CreatedById);
        if (mode == 'throw') throw new EvtException('boom');
        if (mode == 'republish' && runs < 3) EventBus.publish(new Sb_Event__e(Note__c = 'again' + runs, Count__c = runs));
        if (mode == 'dml') insert new Sb_Trig__c(Code__c = 'from event');
    }
}
