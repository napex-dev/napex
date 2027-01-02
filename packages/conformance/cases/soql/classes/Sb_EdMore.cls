public class Sb_EdMore {
    static Set<String> standard(List<EntityDefinition> rows) {
        Set<String> names = new Set<String>();
        for (Integer i = 0; i < rows.size(); i++) if (!rows[i].QualifiedApiName.contains('__')) names.add(rows[i].QualifiedApiName);
        return names;
    }
    static void show(String label, Set<String> names) {
        List<String> sorted = new List<String>(names);
        sorted.sort();
        System.debug(label + ' ' + sorted.size());
        String line = '';
        for (String n : sorted) {
            if (line.length() + n.length() > 3800) {
                System.debug(line);
                line = '';
            }
            line += n + ' ';
        }
        if (line != '') System.debug(line);
    }
    static Set<String> undescribed(Set<String> names, Map<String, Schema.SObjectType> described) {
        Set<String> out = new Set<String>();
        for (String n : names) if (!described.containsKey(n)) out.add(n);
        return out;
    }
    public static void run() {
        Set<String> user = standard([SELECT QualifiedApiName FROM EntityDefinition WITH USER_MODE]);
        Set<String> every = standard([SELECT QualifiedApiName FROM EntityDefinition WITH SYSTEM_MODE]);
        Set<String> missing = every.clone();
        missing.removeAll(user);
        show('missing in user mode', missing);
        Map<String, Schema.SObjectType> described = Schema.getGlobalDescribe();
        Set<String> lacked = undescribed(every, described);
        System.debug('missing in user mode equals rows not described ' + (missing == lacked));
        Set<String> onlyMissing = missing.clone();
        onlyMissing.removeAll(lacked);
        show('missing in user mode but described', onlyMissing);
        show('in user mode but not described', undescribed(user, described));
        Set<String> withoutRow = new Set<String>();
        for (String key : described.keySet()) if (!key.contains('__')) withoutRow.add(described.get(key).getDescribe().getName());
        withoutRow.removeAll(every);
        show('described with no row', withoutRow);
        String query = 'SELECT QualifiedApiName, Label FROM EntityDefinition WHERE PublisherId = \'System\' AND IsApexTriggerable = true AND IsCustomizable = false AND IsSearchable = false AND IsQueryable = false AND QualifiedApiName LIKE \'%ChangeEvent\'';
        Set<String> userEvents = standard(Database.query(query + ' WITH USER_MODE ORDER BY Label'));
        Set<String> allEvents = standard(Database.query(query + ' WITH SYSTEM_MODE ORDER BY Label'));
        System.debug('4 user ' + userEvents.size() + ' system ' + allEvents.size());
        Set<String> beyond = allEvents.clone();
        beyond.removeAll(userEvents);
        show('4 beyond user mode', beyond);
        Set<String> own = new Set<String>{ 'btcdev__AsyncResult__c', 'btcdev__AsyncResultLink__c', 'Sb_Private__c', 'Sb_Open__c', 'Sb_Fed__c' };
        for (String pattern : new List<String>{ 'As%', 'S%' }) {
            List<String> ordered = new List<String>();
            List<EntityDefinition> rows = [SELECT QualifiedApiName, Label FROM EntityDefinition WHERE Label LIKE :pattern ORDER BY Label];
            for (EntityDefinition e : rows) {
                if (!e.QualifiedApiName.contains('__') || own.contains(e.QualifiedApiName)) ordered.add(e.QualifiedApiName + '=' + e.Label);
            }
            Set<Integer> shown = new Set<Integer>();
            for (Integer i = 0; i < ordered.size(); i++) {
                if (ordered[i].contains('__')) for (Integer j = Math.max(0, i - 2); j <= Math.min(ordered.size() - 1, i + 2); j++) shown.add(j);
            }
            List<String> near = new List<String>();
            for (Integer i = 0; i < ordered.size(); i++) if (shown.contains(i)) near.add(ordered[i]);
            System.debug(pattern + ' ' + String.join(near, ', '));
        }
    }
}
