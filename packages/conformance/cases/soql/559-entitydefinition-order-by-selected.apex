// ORDER BY of EntityDefinition on a key the SELECT does not list, beside the same key selected.
String shown(EntityDefinition e, String column) {
    String s = String.valueOf(e.get(column));
    return s != null && s.startsWith('01I') ? '01I..' : s;
}
void attempt(String tag, String soql, String column) {
    try {
        List<String> out = new List<String>();
        for (EntityDefinition e : Database.query(soql)) out.add(shown(e, column));
        System.debug(tag + ' => ' + String.join(out, ' '));
    } catch (Exception x) {
        System.debug(tag + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
String among(List<String> names) {
    return ' FROM EntityDefinition WHERE QualifiedApiName IN (\'' + String.join(names, '\', \'') + '\')';
}
List<String> base = new List<String>{ 'Sb_Open__c', 'Contact', 'Account', 'Pricebook2', 'OrderItem' };
Map<String, List<String>> extras = new Map<String, List<String>>{
    'NamespacePrefix' => new List<String>{ 'btcdev__AsyncResult__c' },
    'IsCustomSetting' => new List<String>{ 'Sb_Hier__c' },
    'InternalSharingModel' => new List<String>{ 'Sb_Private__c', 'Lead' }
};
for (String f : new List<String>{ 'DeveloperName', 'NamespacePrefix', 'Label', 'MasterLabel', 'PluralLabel', 'KeyPrefix', 'DurableId', 'IsCustomSetting', 'DeploymentStatus', 'InternalSharingModel' }) {
    List<String> names = base.clone();
    if (extras.containsKey(f)) names.addAll(extras.get(f));
    String scope = among(names);
    attempt(f + ' none', 'SELECT QualifiedApiName' + scope, 'QualifiedApiName');
    attempt(f + ' selected', 'SELECT QualifiedApiName, ' + f + scope + ' ORDER BY ' + f + ' DESC, QualifiedApiName', 'QualifiedApiName');
    attempt(f + ' unselected+name', 'SELECT QualifiedApiName' + scope + ' ORDER BY ' + f + ' DESC, QualifiedApiName', 'QualifiedApiName');
    attempt(f + ' unselected', 'SELECT QualifiedApiName' + scope + ' ORDER BY ' + f + ' DESC', 'QualifiedApiName');
    attempt(f + ' unselected limit 2', 'SELECT QualifiedApiName' + scope + ' ORDER BY ' + f + ' DESC LIMIT 2', 'QualifiedApiName');
    attempt(f + ' unselected+name limit 2', 'SELECT QualifiedApiName' + scope + ' ORDER BY ' + f + ' DESC, QualifiedApiName LIMIT 2', 'QualifiedApiName');
}
String scope = among(base);
attempt('Label by name desc', 'SELECT Label' + scope + ' ORDER BY QualifiedApiName DESC', 'Label');
attempt('DurableId by name desc', 'SELECT DurableId' + scope + ' ORDER BY QualifiedApiName DESC', 'DurableId');
attempt('Id by DurableId desc', 'SELECT Id' + scope + ' ORDER BY DurableId DESC', 'DurableId');
attempt('like', 'SELECT QualifiedApiName, DeveloperName FROM EntityDefinition WHERE QualifiedApiName LIKE \'Sb_Open%\' ORDER BY DeveloperName, QualifiedApiName', 'QualifiedApiName');
