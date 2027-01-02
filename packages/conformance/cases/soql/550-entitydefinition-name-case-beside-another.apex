// The case of a name in a condition of a query of EntityDefinition, written before or after a second condition.
// The order of the rows of EntityDefinition with no ORDER BY, for equalities joined by OR, in three transactions.
void attempt(String condition) {
    try {
        List<String> names = new List<String>();
        for (EntityDefinition e : Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + condition)) names.add(e.QualifiedApiName);
        System.debug(condition + ' => ' + names.size() + ' ' + String.join(names, ' '));
    } catch (Exception x) {
        System.debug(condition + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
for (String c : new List<String>{
    'Label = \'Account\' AND QualifiedApiName = \'account\'',
    'IsCustomSetting = false AND QualifiedApiName IN (\'lead\', \'account\')',
    'KeyPrefix IN (\'001\', \'00Q\') AND DurableId IN (\'lead\', \'account\')',
    'QualifiedApiName = \'account\' AND QualifiedApiName = \'Account\'',
    'QualifiedApiName = \'Account\' AND QualifiedApiName = \'account\'',
    'QualifiedApiName = \'account\' AND DurableId = \'Account\'',
    'QualifiedApiName = \'account\' AND DurableId = \'account\'',
    'DurableId = \'account\' AND QualifiedApiName = \'Account\'',
    '(QualifiedApiName = \'account\' OR QualifiedApiName = \'lead\') AND IsCustomSetting = false',
    'QualifiedApiName LIKE \'acc%\' AND DurableId = \'account\'',
    'KeyPrefix = \'001\' AND DeveloperName = \'account\'',
    'QualifiedApiName IN (\'lead\', \'account\') AND QualifiedApiName != \'Lead\''
}) attempt(c);
