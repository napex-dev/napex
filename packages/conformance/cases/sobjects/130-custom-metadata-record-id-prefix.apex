// A custom metadata type's key prefix, and which Ids its records take (dlrs sets `m007A0000000Ua6QAE` on a record by hand).
String prefix = Sb_Setting__mdt.sObjectType.getDescribe().getKeyPrefix();
System.debug('setting prefix ' + prefix);
System.debug('entity prefix ' + Sb_Entity__mdt.sObjectType.getDescribe().getKeyPrefix());
Sb_Setting__mdt a = new Sb_Setting__mdt(Id = prefix + '00000000000000D', Label = 'A');
System.debug('constructor id ' + a.Id);
Sb_Setting__mdt b = new Sb_Setting__mdt(Label = 'B');
b.Id = prefix + '7A0000000Ua6QAE';
System.debug('assigned id ' + b.Id);
try {
    b.Id = 'a047A0000000Ua6QAE';
    System.debug('foreign prefix ' + b.Id);
} catch (Exception e) {
    System.debug('foreign prefix: ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    Sb_Setting__mdt c = new Sb_Setting__mdt(Id = 'm007A0000000Ua6QAE');
    System.debug('m00 on setting ' + c.Id);
} catch (Exception e) {
    System.debug('m00 on setting: ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    Sb_Entity__mdt d = new Sb_Entity__mdt(Id = 'm007A0000000Ua6QAE');
    System.debug('m00 on entity ' + d.Id);
} catch (Exception e) {
    System.debug('m00 on entity: ' + e.getTypeName() + ': ' + e.getMessage());
}
