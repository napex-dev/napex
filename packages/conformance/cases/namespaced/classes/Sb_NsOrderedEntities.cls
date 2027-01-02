public class Sb_NsOrderedEntities {
    public static void show() {
        for (String c : new List<String>{
            'NamespacePrefix = \'maxm\'', 'QualifiedApiName LIKE \'maxm%\'', 'QualifiedApiName LIKE \'Sb%\'',
            'QualifiedApiName = \'Sb_Ns__ChangeEvent\'', 'QualifiedApiName = \'Sb_Ns__Share\'',
            'QualifiedApiName = \'maxm__Sb_Ns__ChangeEvent\'', 'QualifiedApiName = \'maxm__Sb_Ns__Share\''
        }) {
            try {
                List<EntityDefinition> rows = Database.query('SELECT QualifiedApiName, DeveloperName, NamespacePrefix, PublisherId, KeyPrefix FROM EntityDefinition WHERE ' + c + ' ORDER BY QualifiedApiName');
                System.debug(c + ' => ' + rows.size());
                for (Integer i = 0; i < rows.size(); i++) {
                    EntityDefinition e = rows[i];
                    System.debug('  ' + e.QualifiedApiName + ' | ' + e.DeveloperName + ' | ' + e.NamespacePrefix + ' | ' + e.PublisherId + ' | ' + (e.KeyPrefix == null ? null : e.KeyPrefix.length()));
                }
            } catch (Exception x) {
                System.debug(c + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
            }
        }
    }
}
