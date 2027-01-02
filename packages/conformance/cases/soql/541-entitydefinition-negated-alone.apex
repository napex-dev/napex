// != and NOT IN as the only condition of a query of EntityDefinition: whether the row of Lead is among them.
for (String c : new List<String>{
    'DeveloperName != \'lead\'',
    'DeveloperName NOT IN (\'lead\', \'x\')',
    'Label != \'lead\'',
    'Label NOT IN (\'lead\', \'x\')',
    'MasterLabel != \'lead\'',
    'MasterLabel NOT IN (\'lead\', \'x\')',
    'PluralLabel != \'leads\'',
    'PluralLabel NOT IN (\'leads\', \'x\')',
    'KeyPrefix != \'00q\'',
    'KeyPrefix NOT IN (\'00q\', \'x\')',
    'NamespacePrefix != \'BTCDEV\'',
    'NamespacePrefix NOT IN (\'BTCDEV\', \'x\')',
    'DurableId != \'lead\'',
    'DurableId NOT IN (\'lead\', \'x\')'
}) {
    try {
        Boolean lead = false;
        for (EntityDefinition e : Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + c)) lead = lead || e.QualifiedApiName == 'Lead';
        System.debug(c + ' => ' + lead);
    } catch (Exception x) {
        System.debug(c + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
    }
}
