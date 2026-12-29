// What Sb_OwnerSwapAccountTrg, Sb_OwnerSwapLeadTrg and Sb_OwnerSwapParentTrg do before a save: nothing unless a test sets it.
public class Sb_OwnerSwap {
    public static Id to;
    public static Boolean touch = false;

    public static void run(List<SObject> records) {
        for (SObject r : records) {
            if (to != null) r.put('OwnerId', to);
            if (touch) r.put(r.getSObjectType() == Sb_Parent__c.SObjectType ? 'Name' : 'Description', 'touched');
        }
    }
}
