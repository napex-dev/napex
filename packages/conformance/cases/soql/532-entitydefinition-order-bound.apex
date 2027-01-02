// The order of the rows of EntityDefinition with no ORDER BY, for a bound list or set, in three transactions.
void attempt(String condition) {
    try {
        List<String> names = new List<String>();
        for (EntityDefinition e : Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + condition)) names.add(e.QualifiedApiName);
        System.debug(condition + ' => ' + names.size() + ' ' + String.join(names, ' '));
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
List<String> prefixes = new List<String>{ '701', '00Q', '001', '500' };
Set<String> prefixSet = new Set<String>{ '701', '00Q', '001', '500' };
List<String> named = new List<String>{ 'task', 'Lead', 'contact', 'Account' };
Set<String> nameSet = new Set<String>{ 'task', 'Lead', 'contact', 'Account' };
String shown(List<EntityDefinition> rows) {
    List<String> out = new List<String>();
    for (EntityDefinition e : rows) out.add(e.QualifiedApiName);
    return String.join(out, ' ');
}
System.debug('list ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix IN :prefixes]));
System.debug('set ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix IN :prefixSet]));
System.debug('list ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :named]));
System.debug('set ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :nameSet]));
// next transaction
void attempt(String condition) {
    try {
        List<String> names = new List<String>();
        for (EntityDefinition e : Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + condition)) names.add(e.QualifiedApiName);
        System.debug(condition + ' => ' + names.size() + ' ' + String.join(names, ' '));
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
List<String> prefixes = new List<String>{ '701', '00Q', '001', '500' };
Set<String> prefixSet = new Set<String>{ '701', '00Q', '001', '500' };
List<String> named = new List<String>{ 'task', 'Lead', 'contact', 'Account' };
Set<String> nameSet = new Set<String>{ 'task', 'Lead', 'contact', 'Account' };
String shown(List<EntityDefinition> rows) {
    List<String> out = new List<String>();
    for (EntityDefinition e : rows) out.add(e.QualifiedApiName);
    return String.join(out, ' ');
}
System.debug('list ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix IN :prefixes]));
System.debug('set ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix IN :prefixSet]));
System.debug('list ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :named]));
System.debug('set ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :nameSet]));
// next transaction
void attempt(String condition) {
    try {
        List<String> names = new List<String>();
        for (EntityDefinition e : Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + condition)) names.add(e.QualifiedApiName);
        System.debug(condition + ' => ' + names.size() + ' ' + String.join(names, ' '));
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
List<String> prefixes = new List<String>{ '701', '00Q', '001', '500' };
Set<String> prefixSet = new Set<String>{ '701', '00Q', '001', '500' };
List<String> named = new List<String>{ 'task', 'Lead', 'contact', 'Account' };
Set<String> nameSet = new Set<String>{ 'task', 'Lead', 'contact', 'Account' };
String shown(List<EntityDefinition> rows) {
    List<String> out = new List<String>();
    for (EntityDefinition e : rows) out.add(e.QualifiedApiName);
    return String.join(out, ' ');
}
System.debug('list ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix IN :prefixes]));
System.debug('set ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix IN :prefixSet]));
System.debug('list ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :named]));
System.debug('set ' + shown([SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :nameSet]));
