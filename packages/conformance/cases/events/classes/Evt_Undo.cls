public class Evt_Undo {
    public static List<String> got = new List<String>();

    public static void publish(String tag) {
        EventBus.publish(new Sb_Event__e(Note__c = 'after ' + tag));
        EventBus.publish(new Sb_Imm__e(Note__c = 'imm ' + tag));
    }
}
