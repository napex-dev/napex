@IsTest
private class Tst_EventBusTwoTypesIds {
    static String ids(List<SObject> evs) {
        List<String> out = new List<String>();
        for (Database.SaveResult r : EventBus.publish(evs)) out.add(String.valueOf(r.getId()).substring(0, 5) + String.valueOf(r.getId()).substring(5, 15).replaceFirst('^0+', ''));
        return String.join(out, ',');
    }

    /** The Ids a call of mixed types gets, and a second call after it. */
    @IsTest
    static void idsOfMixedTypes() {
        String first = ids(new List<SObject>{ new Sb_Event__e(Note__c = 'a'), new Sb_Event__e(Note__c = 'b'), new Sb_Event2__e(Note__c = 'x') });
        String second = ids(new List<SObject>{ new Sb_Event2__e(Note__c = 'y'), new Sb_Event__e(Note__c = 'c'), new Sb_Event__e(Note__c = 'd'), new Sb_Event2__e(Note__c = 'z') });
        String third = ids(new List<SObject>{ new Sb_Event__e(Note__c = 'e'), new Sb_Event__e(Note__c = 'f') });
        System.assertEquals('e00xx1,e00xx2,e01xx1 | e01xx1,e00xx1,e00xx2,e01xx1 | e00xx1,e00xx2', first + ' | ' + second + ' | ' + third);
    }
}
