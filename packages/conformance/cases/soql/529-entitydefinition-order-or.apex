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
    'QualifiedApiName = \'Task\' OR QualifiedApiName = \'account\' OR QualifiedApiName = \'Lead\'',
    'KeyPrefix = \'701\' OR KeyPrefix = \'500\' OR KeyPrefix = \'00Q\' OR KeyPrefix = \'001\'',
    'DurableId = \'lead\' OR DurableId = \'Account\' OR DurableId = \'Contact\''
}) attempt(c);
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
for (String c : new List<String>{
    'QualifiedApiName = \'Task\' OR QualifiedApiName = \'account\' OR QualifiedApiName = \'Lead\'',
    'KeyPrefix = \'701\' OR KeyPrefix = \'500\' OR KeyPrefix = \'00Q\' OR KeyPrefix = \'001\'',
    'DurableId = \'lead\' OR DurableId = \'Account\' OR DurableId = \'Contact\''
}) attempt(c);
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
for (String c : new List<String>{
    'QualifiedApiName = \'Task\' OR QualifiedApiName = \'account\' OR QualifiedApiName = \'Lead\'',
    'KeyPrefix = \'701\' OR KeyPrefix = \'500\' OR KeyPrefix = \'00Q\' OR KeyPrefix = \'001\'',
    'DurableId = \'lead\' OR DurableId = \'Account\' OR DurableId = \'Contact\''
}) attempt(c);
