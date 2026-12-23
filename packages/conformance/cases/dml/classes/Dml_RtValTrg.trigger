// Shows the defaults that read $RecordType as a before trigger sees them, and changes or clears the record type (cases/dml/362).
trigger Dml_RtValTrg on Sb_RtVal__c (before insert) {
    for (Sb_RtVal__c r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('trg')) continue;
        System.debug(r.Name + ' before: has a type ' + (r.RecordTypeId != null) + ' kind ' + r.Kind__c + ' marked ' + r.Marked__c + ' name ' + r.RtName__c + ' developer name ' + r.RtDev__c);
        if (r.Name == 'trg switch') r.RecordTypeId = Sb_RtVal__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName().get('Sb_ValTwo').getRecordTypeId();
        if (r.Name == 'trg clear') r.RtName__c = null;
        if (r.Name == 'trg null type') r.RecordTypeId = Sb_RtVal__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName().get('Sb_ValTwo').getRecordTypeId();
        if (r.Name == 'trg blank type') r.RecordTypeId = null;
    }
}
