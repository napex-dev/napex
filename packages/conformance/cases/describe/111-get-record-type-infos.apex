for (Schema.SObjectType t : new List<Schema.SObjectType>{ Account.SObjectType, Contact.SObjectType, Case.SObjectType }) {
    List<Schema.RecordTypeInfo> infos = t.getDescribe().getRecordTypeInfos();
    System.debug(t + ' count ' + infos.size());
    for (Schema.RecordTypeInfo i : infos) {
        System.debug(t + ' ' + i.getName() + ' ' + i.getDeveloperName() + ' master=' + i.isMaster() + ' default=' + i.isDefaultRecordTypeMapping() + ' active=' + i.isActive());
    }
}
