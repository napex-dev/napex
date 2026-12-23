for (Schema.RecordTypeInfo i : Sb_RtPick__c.SObjectType.getDescribe().getRecordTypeInfos()) {
    System.debug(i.getDeveloperName() + ' master=' + i.isMaster() + ' available=' + i.isAvailable() + ' active=' + i.isActive() + ' default=' + i.isDefaultRecordTypeMapping());
}
Id second = Sb_RtPick__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName().get('Sb_RtSecond').getRecordTypeId();
System.debug(Sb_RtPick__c.SObjectType.getDescribe().getRecordTypeInfosById().get(second).isAvailable());
System.debug(Account.SObjectType.getDescribe().getRecordTypeInfosById().get(Account.SObjectType.getDescribe().getRecordTypeInfos()[0].getRecordTypeId()).isAvailable());
