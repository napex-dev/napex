// = and IN on a text field of EntityDefinition in another case, as the only condition.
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
    'DeveloperName = \'lead\'',
    'DeveloperName IN (\'lead\', \'x\')',
    'Label = \'lead\'',
    'Label IN (\'lead\', \'x\')',
    'MasterLabel = \'lead\'',
    'MasterLabel IN (\'lead\', \'x\')',
    'PluralLabel = \'leads\'',
    'PluralLabel IN (\'leads\', \'x\')',
    'KeyPrefix = \'00q\'',
    'KeyPrefix IN (\'00q\', \'x\')',
    'NamespacePrefix = \'BTCDEV\'',
    'NamespacePrefix IN (\'BTCDEV\', \'x\')',
    'DurableId = \'lead\'',
    'DurableId IN (\'lead\', \'x\')'
}) attempt(c);
