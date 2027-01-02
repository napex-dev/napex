public class Sb_EdProjects {
    static final Set<String> OWN = new Set<String>{ 'Sb_Private__c', 'Sb_Open__c', 'Sb_Hier__c', 'Sb_List__c', 'Sb_Fed__c', 'Sb_Hist__c', 'Sb_Event__e', 'Sb_Event2__e', 'Sb_Imm__e', 'Sb_Flow_Event__e', 'Sb_Flow_Event2__e', 'Sb_Entity__mdt', 'btcdev__AsyncResult__c' };
    public static String names(List<EntityDefinition> rows) {
        List<String> out = new List<String>();
        Integer standard = 0;
        for (EntityDefinition e : rows) {
            String n = e.QualifiedApiName;
            if (!n.contains('__')) standard++;
            if (!n.contains('__') || OWN.contains(n)) out.add(n);
        }
        return standard + ' standard: ' + String.join(out, ' ');
    }
    static void shown(String label, List<EntityDefinition> literal, String query) {
        System.debug(label + ' [] ' + names(literal));
        try {
            System.debug(label + ' query the same ' + (names(Database.query(query)) == names(literal)));
        } catch (Exception x) {
            System.debug(label + ' query ! ' + x.getTypeName() + ': ' + x.getMessage());
        }
    }
    public static void kerndx() {
        shown('1', [SELECT InternalSharingModel, Label, QualifiedApiName, NamespacePrefix FROM EntityDefinition WHERE IsCustomizable = true AND IsTriggerable = true ORDER BY Label ASC],
            'SELECT InternalSharingModel, Label, QualifiedApiName, NamespacePrefix FROM EntityDefinition WHERE IsCustomizable = true AND IsTriggerable = true ORDER BY Label ASC');
        String base = 'SELECT InternalSharingModel, Label, QualifiedApiName, NamespacePrefix FROM EntityDefinition WHERE IsCustomizable = true AND IsTriggerable = true';
        String plain = names(Database.query(base + ' ORDER BY Label ASC'));
        for (String way : new List<String>{ 'ASC NULLS FIRST', 'ASC NULLS LAST' }) System.debug('1 ' + way + ' the same ' + (names(Database.query(base + ' ORDER BY Label ' + way)) == plain));
        System.debug('1 DESC ' + names(Database.query(base + ' ORDER BY Label DESC')));
        System.debug('1 SYSTEM_MODE ' + names(Database.query(base + ' WITH SYSTEM_MODE ORDER BY Label ASC NULLS LAST')));
        System.debug('1 USER_MODE the same ' + (names(Database.query(base + ' WITH USER_MODE ORDER BY Label ASC')) == plain));
    }
    public static void events() {
        shown('2', [SELECT QualifiedApiName, Label FROM EntityDefinition WHERE IsCustomizable = false AND IsEverCreatable = true AND QualifiedApiName LIKE '%Event' ORDER BY Label],
            'SELECT QualifiedApiName, Label FROM EntityDefinition WHERE IsCustomizable = false AND IsEverCreatable = true AND QualifiedApiName LIKE \'%Event\' ORDER BY Label');
        System.debug('2 SYSTEM_MODE ' + names([SELECT QualifiedApiName, Label FROM EntityDefinition WHERE IsCustomizable = false AND IsEverCreatable = true AND QualifiedApiName LIKE '%Event' WITH SYSTEM_MODE ORDER BY Label]));
        shown('3', [SELECT QualifiedApiName, Label FROM EntityDefinition WHERE KeyPrefix LIKE 'e%' ORDER BY Label],
            'SELECT QualifiedApiName, Label FROM EntityDefinition WHERE KeyPrefix LIKE \'e%\' ORDER BY Label');
        System.debug('3 E% ' + names([SELECT QualifiedApiName, Label FROM EntityDefinition WHERE KeyPrefix LIKE 'E%' ORDER BY Label]));
        System.debug('3 SYSTEM_MODE ' + names([SELECT QualifiedApiName, Label FROM EntityDefinition WHERE KeyPrefix LIKE 'e%' WITH SYSTEM_MODE ORDER BY Label]));
        shown('4', [SELECT QualifiedApiName, Label FROM EntityDefinition WHERE PublisherId = 'System' AND IsApexTriggerable = true AND IsCustomizable = false AND IsSearchable = false AND IsQueryable = false AND QualifiedApiName LIKE '%ChangeEvent' ORDER BY Label],
            'SELECT QualifiedApiName, Label FROM EntityDefinition WHERE PublisherId = \'System\' AND IsApexTriggerable = true AND IsCustomizable = false AND IsSearchable = false AND IsQueryable = false AND QualifiedApiName LIKE \'%ChangeEvent\' ORDER BY Label');
        shown('5', [SELECT QualifiedApiName, Label FROM EntityDefinition WHERE IsIdEnabled = true AND IsSearchable = true AND IsTriggerable = true AND QualifiedApiName IN ('Account')],
            'SELECT QualifiedApiName, Label FROM EntityDefinition WHERE IsIdEnabled = true AND IsSearchable = true AND IsTriggerable = true AND QualifiedApiName IN (\'Account\')');
    }
    static String sortedNames(List<EntityDefinition> rows) {
        List<String> parts = names(rows).split(': ', 2);
        List<String> sorted = parts[1].split(' ');
        sorted.sort();
        return parts[0] + ': ' + String.join(sorted, ' ');
    }
    public static void rollups() {
        List<EntityDefinition> user = [SELECT QualifiedApiName FROM EntityDefinition WHERE IsCustomSetting = FALSE AND IsCustomizable = TRUE AND isApexTriggerable = TRUE WITH USER_MODE];
        System.debug('6 [] ' + sortedNames(user));
        System.debug('6 query the same ' + (sortedNames(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE IsCustomSetting = FALSE AND IsCustomizable = TRUE AND isApexTriggerable = TRUE WITH USER_MODE')) == sortedNames(user)));
        System.debug('6 no clause the same ' + (sortedNames([SELECT QualifiedApiName FROM EntityDefinition WHERE IsCustomSetting = FALSE AND IsCustomizable = TRUE AND isApexTriggerable = TRUE]) == sortedNames(user)));
        System.debug('6 SYSTEM_MODE ' + sortedNames([SELECT QualifiedApiName FROM EntityDefinition WHERE IsCustomSetting = FALSE AND IsCustomizable = TRUE AND isApexTriggerable = TRUE WITH SYSTEM_MODE]));
        System.debug('all, no clause ' + standard([SELECT QualifiedApiName FROM EntityDefinition]));
        System.debug('all, system mode ' + standard([SELECT QualifiedApiName FROM EntityDefinition WITH SYSTEM_MODE]));
        System.debug('all, user mode ' + standard([SELECT QualifiedApiName FROM EntityDefinition WITH USER_MODE]));
    }
    public static Integer standard(List<EntityDefinition> rows) {
        Integer n = 0;
        for (Integer i = 0; i < rows.size(); i++) if (!rows[i].QualifiedApiName.contains('__')) n++;
        return n;
    }
    static void fields(String label, List<EntityDefinition> rows) {
        Integer missing = 0, empty = 0, filled = 0, children = 0;
        String failed = null;
        for (Integer i = 0; i < rows.size(); i++) {
            if (rows[i].QualifiedApiName.contains('__')) continue;
            try {
                List<SObject> child = rows[i].getSObjects('Fields');
                if (child == null) missing++;
                else if (child.isEmpty()) empty++;
                else { filled++; children += child.size(); }
            } catch (Exception x) {
                failed = x.getTypeName() + ': ' + x.getMessage();
            }
        }
        System.debug(label + ' standard ' + standard(rows) + ' null ' + missing + ' empty ' + empty + ' filled ' + (filled > 0) + ' failed ' + failed);
    }
    public static void recipes() {
        try {
            fields('7 []', [SELECT QualifiedApiName, (SELECT DeveloperName, DataType FROM Fields WHERE IsCalculated = TRUE) FROM EntityDefinition]);
        } catch (Exception x) {
            System.debug('7 [] ! ' + x.getTypeName() + ': ' + x.getMessage());
        }
        try {
            fields('7 query', Database.query('SELECT QualifiedApiName, (SELECT DeveloperName, DataType FROM Fields WHERE IsCalculated = TRUE) FROM EntityDefinition'));
        } catch (Exception x) {
            System.debug('7 query ! ' + x.getTypeName() + ': ' + x.getMessage());
        }
        for (Integer max : new List<Integer>{ 1, 200, 201, 2000 }) {
            try {
                List<EntityDefinition> rows = Database.query('SELECT QualifiedApiName, (SELECT DeveloperName, DataType FROM Fields WHERE IsCalculated = TRUE) FROM EntityDefinition LIMIT ' + max);
                System.debug('7 LIMIT ' + max + ' ' + (max < 2000 ? String.valueOf(rows.size()) : 'over 1500 ' + (rows.size() > 1500)));
            } catch (Exception x) {
                System.debug('7 LIMIT ' + max + ' ! ' + x.getTypeName() + ': ' + x.getMessage());
            }
        }
        try {
            System.debug('7 without the subquery ' + standard([SELECT QualifiedApiName FROM EntityDefinition]));
        } catch (Exception x) {
            System.debug('7 without ! ' + x.getTypeName() + ': ' + x.getMessage());
        }
        EntityDefinition one = [SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName = 'Account'];
        try {
            System.debug('getSObjects of an unqueried Fields ' + one.getSObjects('Fields'));
        } catch (Exception x) {
            System.debug('getSObjects of an unqueried Fields ! ' + x.getTypeName() + ': ' + x.getMessage());
        }
        EntityDefinition made = [SELECT QualifiedApiName, (SELECT DeveloperName, DataType FROM Fields WHERE IsCalculated = TRUE) FROM EntityDefinition WHERE QualifiedApiName = 'Sb_Formula__c'];
        List<String> calculated = new List<String>();
        for (SObject row : made.getSObjects('Fields')) calculated.add(row.get('DeveloperName') + ' ' + row.get('DataType'));
        System.debug('Sb_Formula__c ' + calculated);
    }
    static String tried(String way, String query) {
        try {
            Integer n = 0;
            if (way == 'list') n = Math.min(1, Database.query(query).size()) * 0 + Database.query(query).size();
            if (way == 'for') for (SObject row : Database.query(query)) n++;
            if (way == 'batch') for (List<EntityDefinition> batch : [SELECT QualifiedApiName FROM EntityDefinition LIMIT 201]) n += batch.size();
            if (way == 'locator') {
                Database.QueryLocatorIterator it = Database.getQueryLocator(query).iterator();
                while (it.hasNext()) { it.next(); n++; }
            }
            return String.valueOf(n);
        } catch (Exception x) {
            return x.getTypeName() + ': ' + x.getMessage();
        }
    }
    public static void limits() {
        String q = 'SELECT QualifiedApiName FROM EntityDefinition';
        System.debug('list over 1500 ' + (Database.query(q).size() > 1500));
        System.debug('count is size ' + (Database.countQuery('SELECT COUNT() FROM EntityDefinition') == Database.query(q).size()));
        System.debug('LIMIT 2000 is size ' + (Database.query(q + ' LIMIT 2000').size() == Database.query(q).size()));
        System.debug('LIMIT 2001 is size ' + (Database.query(q + ' LIMIT 2001').size() == Database.query(q).size()));
        System.debug('LIMIT 50000 is size ' + (Database.query(q + ' LIMIT 50000').size() == Database.query(q).size()));
        for (String max : new List<String>{ ' LIMIT 200', ' LIMIT 201', '' }) System.debug('for' + max + ' ' + tried('for', q + max));
        System.debug('batch 201 ' + tried('batch', q));
        System.debug('locator 201 ' + tried('locator', q + ' LIMIT 201'));
        for (String tail : new List<String>{ ' LIMIT 3 OFFSET 2000', ' LIMIT 3 OFFSET 2001', ' LIMIT 3 OFFSET 200' }) System.debug(tail + ' ' + tried('list', q + ' ORDER BY QualifiedApiName' + tail));
    }
    public static void order() {
        System.debug('labels A% ' + names([SELECT QualifiedApiName, Label FROM EntityDefinition WHERE Label LIKE 'A%' ORDER BY Label]));
        System.debug('labels D% ' + names([SELECT QualifiedApiName, Label FROM EntityDefinition WHERE Label LIKE 'D%' ORDER BY Label]));
        List<String> twice = new List<String>{ 'Translation', 'Case History', 'Group', 'Group Member', 'Calendar', 'Activity History', 'Site', 'D&B Company', 'Flow Version', 'Work Capacity Limit Feed', 'Privacy RTBF Request' };
        for (String way : new List<String>{ 'Label', 'Label DESC', 'Label, QualifiedApiName' }) {
            System.debug('ties ' + way + ' ' + names(Database.query('SELECT QualifiedApiName, Label FROM EntityDefinition WHERE Label IN :twice ORDER BY ' + way)));
        }
        System.debug('ties named ' + names([SELECT QualifiedApiName, Label FROM EntityDefinition WHERE QualifiedApiName IN ('TopicLocalization', 'RecordTypeLocalization', 'GroupMember', 'CollaborationGroupMember', 'Group', 'CollaborationGroup') ORDER BY Label]));
        System.debug('unselected key ' + names([SELECT QualifiedApiName FROM EntityDefinition WHERE Label LIKE 'D%' ORDER BY Label]));
        System.debug('prefix null ' + names([SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix = null ORDER BY QualifiedApiName]));
        System.debug('prefix like any is not null ' + (standard([SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix LIKE '%']) == standard([SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix != null])));
        System.debug('AcceptedEventRelation ' + [SELECT KeyPrefix FROM EntityDefinition WHERE QualifiedApiName = 'AcceptedEventRelation'].KeyPrefix);
        for (String pattern : new List<String>{ '0D%', '0d%', 'A0%' }) System.debug(pattern + ' standard ' + standard(Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE KeyPrefix LIKE :pattern')));
    }
    public static void custom() {
        List<String> names = new List<String>();
        for (String o : new List<String>{ 'Sb_Private__c', 'Sb_Open__c', 'Sb_Fed__c', 'Sb_Hist__c', 'Sb_Hier__c', 'Sb_List__c', 'Sb_Event__e', 'Sb_Entity__mdt', 'btcdev__AsyncResult__c' }) {
            names.add(o);
            String stem = o.substringBeforeLast('__');
            for (String kind : new List<String>{ '__Share', '__History', '__Feed', '__ChangeEvent' }) names.add(stem + kind);
        }
        Map<String, Schema.SObjectType> all = Schema.getGlobalDescribe();
        List<EntityDefinition> rows = [SELECT QualifiedApiName, Label, PluralLabel, KeyPrefix, IsCustomizable, IsApexTriggerable, IsTriggerable, IsQueryable, IsSearchable, IsIdEnabled, IsFeedEnabled, IsEverCreatable, IsEverUpdatable, IsEverDeletable, InternalSharingModel, ExternalSharingModel, PublisherId, IsCustomSetting FROM EntityDefinition WHERE QualifiedApiName IN :names ORDER BY QualifiedApiName];
        Set<String> found = new Set<String>();
        for (EntityDefinition e : rows) {
            found.add(e.QualifiedApiName);
            String flags = '';
            for (Boolean b : new List<Boolean>{ e.IsCustomizable, e.IsApexTriggerable, e.IsTriggerable, e.IsQueryable, e.IsSearchable, e.IsIdEnabled, e.IsFeedEnabled, e.IsEverCreatable, e.IsEverUpdatable, e.IsEverDeletable }) flags += b ? '1' : '0';
            String described = 'not described';
            if (all.containsKey(e.QualifiedApiName)) {
                Schema.DescribeSObjectResult d = all.get(e.QualifiedApiName).getDescribe();
                described = 'describe query ' + d.isQueryable() + ' search ' + d.isSearchable() + ' feed ' + d.isFeedEnabled() + ' create ' + d.isCreateable() + ' update ' + d.isUpdateable() + ' delete ' + d.isDeletable();
            }
            System.debug(String.join(new List<String>{ e.QualifiedApiName, e.Label, e.PluralLabel, e.KeyPrefix == null ? 'null' : e.KeyPrefix.substring(0, 1), flags, e.InternalSharingModel, e.ExternalSharingModel, e.PublisherId, String.valueOf(e.IsCustomSetting), described }, '|'));
        }
        for (String n : names) if (!found.contains(n)) System.debug('no row ' + n);
    }
}
