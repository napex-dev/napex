// The KeyPrefix EntityDefinition gives the share, history, feed and change event objects of custom objects, and what filtering on each standard prefix returns.
Set<String> names = new Set<String>();
for (String o : new List<String>{ 'Sb_Private', 'Sb_Fed', 'Sb_Hist', 'Sb_Open', 'Sb_Hier', 'Sb_Formula', 'btcdev__AsyncResult' }) {
    for (String kind : new List<String>{ 'Share', 'History', 'Feed', 'ChangeEvent' }) names.add(o + '__' + kind);
}
for (EntityDefinition e : [SELECT QualifiedApiName, KeyPrefix FROM EntityDefinition WHERE QualifiedApiName IN :names ORDER BY QualifiedApiName]) {
    System.debug(e.QualifiedApiName + ' ' + e.KeyPrefix);
}
for (String way : new List<String>{ '=', 'LIKE' }) {
    for (String prefix : new List<String>{ '02c', '017', '0D5', '1CE' }) {
        List<String> own = new List<String>();
        Integer standard = 0;
        List<EntityDefinition> rows = Database.query('SELECT QualifiedApiName, KeyPrefix FROM EntityDefinition WHERE KeyPrefix ' + way + ' :prefix ORDER BY QualifiedApiName');
        for (EntityDefinition e : rows) {
            if (names.contains(e.QualifiedApiName)) own.add(e.QualifiedApiName);
            if (!e.QualifiedApiName.contains('__')) standard++;
        }
        System.debug(way + ' ' + prefix + ' ' + standard + ' standard: ' + String.join(own, ' '));
    }
}
