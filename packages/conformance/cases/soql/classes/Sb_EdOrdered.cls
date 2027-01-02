public class Sb_EdOrdered {
    static List<String> standard(List<EntityDefinition> rows) {
        List<String> names = new List<String>();
        for (Integer i = 0; i < rows.size(); i++) if (!rows[i].QualifiedApiName.contains('__')) names.add(rows[i].QualifiedApiName);
        return names;
    }
    static void show(String label, List<String> names) {
        System.debug(label + ' ' + names.size());
        String line = '';
        for (String n : names) {
            if (line.length() + n.length() > 3800) {
                System.debug(line);
                line = '';
            }
            line += n + ' ';
        }
        if (line != '') System.debug(line);
    }
    static List<String> beyond(List<String> wider, List<String> narrower) {
        Set<String> seen = new Set<String>(narrower);
        List<String> out = new List<String>();
        for (String n : wider) if (!seen.contains(n)) out.add(n);
        return out;
    }
    static List<EntityDefinition> found(String condition, String mode) {
        return Database.query('SELECT QualifiedApiName FROM EntityDefinition ' + condition + ' ' + mode + ' ORDER BY QualifiedApiName');
    }
    public static void rows() {
        List<String> plain = standard([SELECT QualifiedApiName FROM EntityDefinition ORDER BY QualifiedApiName]);
        List<String> user = standard([SELECT QualifiedApiName FROM EntityDefinition WITH USER_MODE ORDER BY QualifiedApiName]);
        List<String> every = standard([SELECT QualifiedApiName FROM EntityDefinition WITH SYSTEM_MODE ORDER BY QualifiedApiName]);
        System.debug('no WHERE: no clause ' + plain.size() + ' user ' + user.size() + ' system ' + every.size() + ' no clause is user ' + (plain == user));
        show('beyond user mode', beyond(every, user));
        String six = 'WHERE IsCustomSetting = FALSE AND IsCustomizable = TRUE AND IsApexTriggerable = TRUE';
        List<String> sixUser = standard(found(six, 'WITH USER_MODE'));
        List<String> sixSystem = standard(found(six, 'WITH SYSTEM_MODE'));
        show('6 USER_MODE', sixUser);
        show('6 SYSTEM_MODE', sixSystem);
        show('6 beyond user mode', beyond(sixSystem, sixUser));
        for (String pattern : new List<String>{ 'e%', 'E%', '0D%', '0d%', 'A0%' }) {
            String condition = 'WHERE KeyPrefix LIKE \'' + pattern + '\'';
            System.debug('KeyPrefix LIKE ' + pattern + ' standard: no clause ' + standard(found(condition, '')).size() + ' system ' + standard(found(condition, 'WITH SYSTEM_MODE')).size());
        }
        show('KeyPrefix = null', standard(found('WHERE KeyPrefix = null', '')));
        show('KeyPrefix = null SYSTEM_MODE beyond', beyond(standard(found('WHERE KeyPrefix = null', 'WITH SYSTEM_MODE')), standard(found('WHERE KeyPrefix = null', ''))));
    }
    public static void loops() {
        for (String max : new List<String>{ ' LIMIT 200', ' LIMIT 201', '' }) {
            String query = 'SELECT QualifiedApiName FROM EntityDefinition ORDER BY QualifiedApiName' + max;
            Integer ran = 0;
            try {
                for (SObject row : Database.query(query)) ran++;
                System.debug('single rows, Database.query' + max + ' ran ' + ran);
            } catch (Exception x) {
                System.debug('single rows, Database.query' + max + ' ran ' + ran + ' then ' + x.getTypeName() + ': ' + x.getMessage());
            }
        }
        Integer ran = 0;
        Integer seen = 0;
        try {
            for (EntityDefinition e : [SELECT QualifiedApiName FROM EntityDefinition ORDER BY QualifiedApiName LIMIT 200]) ran++;
            System.debug('single rows [] LIMIT 200 ran ' + ran);
        } catch (Exception x) {
            System.debug('single rows [] LIMIT 200 ran ' + ran + ' then ' + x.getTypeName());
        }
        ran = 0;
        try {
            for (EntityDefinition e : [SELECT QualifiedApiName FROM EntityDefinition ORDER BY QualifiedApiName LIMIT 201]) ran++;
            System.debug('single rows [] LIMIT 201 ran ' + ran);
        } catch (Exception x) {
            System.debug('single rows [] LIMIT 201 ran ' + ran + ' then ' + x.getTypeName());
        }
        ran = 0;
        try {
            for (EntityDefinition e : [SELECT QualifiedApiName FROM EntityDefinition ORDER BY QualifiedApiName]) ran++;
            System.debug('single rows [] no LIMIT ran ' + ran);
        } catch (Exception x) {
            System.debug('single rows [] no LIMIT ran ' + ran + ' then ' + x.getTypeName());
        }
        ran = 0;
        try {
            for (List<EntityDefinition> batch : [SELECT QualifiedApiName FROM EntityDefinition ORDER BY QualifiedApiName LIMIT 200]) { ran++; seen += batch.size(); }
            System.debug('lists [] LIMIT 200 ran ' + ran + ' rows ' + seen);
        } catch (Exception x) {
            System.debug('lists [] LIMIT 200 ran ' + ran + ' rows ' + seen + ' then ' + x.getTypeName());
        }
        ran = 0;
        seen = 0;
        try {
            for (List<EntityDefinition> batch : [SELECT QualifiedApiName FROM EntityDefinition ORDER BY QualifiedApiName LIMIT 201]) { ran++; seen += batch.size(); }
            System.debug('lists [] LIMIT 201 ran ' + ran + ' rows ' + seen);
        } catch (Exception x) {
            System.debug('lists [] LIMIT 201 ran ' + ran + ' rows ' + seen + ' then ' + x.getTypeName());
        }
        ran = 0;
        seen = 0;
        try {
            for (List<EntityDefinition> batch : [SELECT QualifiedApiName FROM EntityDefinition ORDER BY QualifiedApiName]) { ran++; seen += batch.size(); }
            System.debug('lists [] no LIMIT ran ' + ran + ' rows ' + seen);
        } catch (Exception x) {
            System.debug('lists [] no LIMIT ran ' + ran + ' rows ' + seen + ' then ' + x.getTypeName());
        }
    }
}
