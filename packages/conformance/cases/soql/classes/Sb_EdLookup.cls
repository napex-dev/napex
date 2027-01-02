public class Sb_EdLookup {
    static final String FLAGGED = 'SELECT QualifiedApiName, Label, PluralLabel, KeyPrefix, IsCustomizable, IsApexTriggerable, IsTriggerable, IsQueryable, IsSearchable, IsIdEnabled, IsFeedEnabled, IsEverCreatable, IsEverUpdatable, IsEverDeletable, InternalSharingModel, ExternalSharingModel, PublisherId FROM EntityDefinition WHERE ';
    static List<String> names(String condition, String mode, List<String> wanted) {
        List<String> out = new List<String>();
        List<EntityDefinition> rows = Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE ' + condition + ' ' + mode + ' ORDER BY QualifiedApiName');
        for (Integer i = 0; i < rows.size(); i++) out.add(rows[i].QualifiedApiName);
        return out;
    }
    static void show(String label, List<String> found) {
        System.debug(label + ' ' + found.size());
        String line = '';
        for (String n : found) {
            if (line.length() + n.length() > 3800) {
                System.debug(line);
                line = '';
            }
            line += n + ' ';
        }
        if (line != '') System.debug(line);
    }
    static String bit(Boolean b) { return b ? '1' : '0'; }
    static void lines(String label, List<EntityDefinition> rows) {
        System.debug(label + ' ' + rows.size());
        for (Integer i = 0; i < rows.size(); i++) {
            EntityDefinition e = rows[i];
            String flags = bit(e.IsCustomizable) + bit(e.IsApexTriggerable) + bit(e.IsTriggerable) + bit(e.IsQueryable) + bit(e.IsSearchable) + bit(e.IsIdEnabled) + bit(e.IsFeedEnabled) + bit(e.IsEverCreatable) + bit(e.IsEverUpdatable) + bit(e.IsEverDeletable);
            System.debug(String.join(new List<String>{ e.QualifiedApiName, e.Label, e.PluralLabel, String.valueOf(e.KeyPrefix), flags, e.InternalSharingModel, e.ExternalSharingModel, e.PublisherId }, '|'));
        }
    }
    public static void sharing() {
        List<String> scanned = names('QualifiedApiName LIKE \'%\\_\\_%\'', '', null);
        Set<String> inScan = new Set<String>(scanned);
        for (String o : new List<String>{ 'btcdev__AsyncResultLink__c', 'btcdev__AsyncResult__c', 'Sb_Formula__c', 'Sb_Hier__c', 'Sb_List__c' }) {
            String stem = o.substringBeforeLast('__');
            List<String> wanted = new List<String>{ o, stem + '__Share', stem + '__Feed', stem + '__History', stem + '__ChangeEvent' };
            List<EntityDefinition> rows = [SELECT QualifiedApiName, InternalSharingModel, ExternalSharingModel FROM EntityDefinition WHERE QualifiedApiName IN :wanted ORDER BY QualifiedApiName];
            Set<String> byName = new Set<String>();
            for (EntityDefinition e : rows) {
                byName.add(e.QualifiedApiName);
                System.debug(e.QualifiedApiName + ' ' + e.InternalSharingModel + '/' + e.ExternalSharingModel);
            }
            for (String n : wanted) System.debug(n + ' by name ' + byName.contains(n) + ' in a scan ' + inScan.contains(n));
        }
    }
    public static void lookup() {
        Set<String> user = new Set<String>(names('QualifiedApiName != null', 'WITH USER_MODE', null));
        List<String> every = names('QualifiedApiName != null', 'WITH SYSTEM_MODE', null);
        List<String> hidden = new List<String>();
        Set<String> rowed = new Set<String>(every);
        for (String n : every) if (!n.contains('__') && !user.contains(n)) hidden.add(n);
        List<String> unrowed = new List<String>();
        Map<String, Schema.SObjectType> described = Schema.getGlobalDescribe();
        for (String key : described.keySet()) {
            String n = described.get(key).getDescribe().getName();
            if (!n.contains('__') && !rowed.contains(n)) unrowed.add(n);
        }
        unrowed.sort();
        show('described, no row in a scan', unrowed);
        List<String> others = new List<String>{ 'AccountBrand', 'OpportunityLineItemSchedule', 'QuoteLineItemSchedule' };
        for (String mode : new List<String>{ 'WITH USER_MODE', 'WITH SYSTEM_MODE' }) {
            for (String kind : new List<String>{ 'hidden', 'unrowed', 'others' }) {
                List<String> wanted = kind == 'hidden' ? hidden : kind == 'unrowed' ? unrowed : others;
                List<EntityDefinition> rows = Database.query('SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN :wanted ' + mode + ' ORDER BY QualifiedApiName');
                List<String> found = new List<String>();
                for (Integer i = 0; i < rows.size(); i++) found.add(rows[i].QualifiedApiName);
                show(mode + ' IN ' + kind + ' of ' + wanted.size() + ' found', found);
            }
            for (String n : new List<String>{ 'TwoFactorInfo', 'LegalEntityFeed' }) {
                for (String field : new List<String>{ 'QualifiedApiName', 'DurableId', 'DeveloperName' }) {
                    System.debug(mode + ' ' + field + ' = ' + n + ' => ' + names(field + ' = \'' + n + '\'', mode, null));
                }
            }
            show(mode + ' LIKE LegalEntity%', names('QualifiedApiName LIKE \'LegalEntity%\'', mode, null));
            show(mode + ' range LegalEntity', names('QualifiedApiName >= \'LegalEntity\' AND QualifiedApiName < \'LegalEntityZ\'', mode, null));
            lines(mode + ' lines of the unrowed', Database.query(FLAGGED + 'QualifiedApiName IN :unrowed ' + mode + ' ORDER BY QualifiedApiName'));
        }
    }
}
