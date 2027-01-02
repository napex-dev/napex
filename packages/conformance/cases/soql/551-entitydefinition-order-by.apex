// ORDER BY on each field of EntityDefinition that Napex can fill, ascending and descending, nulls first and last.
String shown(String f, Object v) {
    if (v == null) return 'null';
    String s = String.valueOf(v);
    if (f == 'KeyPrefix' && s.startsWith('a')) return 'a..';
    return s.startsWith('01I') ? '01I..' : s;
}
void attempt(String f, List<String> names) {
    for (String way : new List<String>{ 'ASC', 'DESC', 'ASC NULLS FIRST', 'ASC NULLS LAST', 'DESC NULLS FIRST', 'DESC NULLS LAST' }) {
        String clause = f + ' ' + way + ', QualifiedApiName';
        try {
            List<String> out = new List<String>();
            for (EntityDefinition e : Database.query('SELECT QualifiedApiName, ' + f + ' FROM EntityDefinition WHERE QualifiedApiName IN :names ORDER BY ' + clause)) out.add(e.QualifiedApiName + '=' + shown(f, e.get(f)));
            System.debug(clause + ' => ' + String.join(out, ' '));
        } catch (Exception x) {
            System.debug(clause + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
        }
    }
}
List<String> ids = new List<String>{ 'Account', 'ActivityHistory', 'Campaign', 'Case', 'Lead', 'Task', 'Sb_Open__c' };
attempt('DurableId', ids);
attempt('KeyPrefix', ids);
List<String> mixed = new List<String>{ 'Account', 'AccountContactRole', 'Campaign', 'Lead', 'Pricebook2', 'Product2', 'Sb_Hier__c', 'Sb_Open__c', 'Sb_OpenRead__c', 'Sb_Private__c' };
for (String f : new List<String>{ 'MasterLabel', 'PluralLabel', 'IsCustomSetting', 'DeploymentStatus', 'InternalSharingModel' }) attempt(f, mixed);
