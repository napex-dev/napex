public class Sb_EdDump {
    public static void page(String lower, String upper) {
        List<EntityDefinition> rows = [SELECT QualifiedApiName, Label, PluralLabel, KeyPrefix, IsCustomizable, IsApexTriggerable, IsTriggerable, IsQueryable, IsSearchable, IsIdEnabled, IsFeedEnabled, IsEverCreatable, IsEverUpdatable, IsEverDeletable, InternalSharingModel, ExternalSharingModel, PublisherId FROM EntityDefinition WHERE QualifiedApiName >= :lower AND QualifiedApiName < :upper WITH SYSTEM_MODE ORDER BY QualifiedApiName];
        for (EntityDefinition e : rows) {
            if (e.QualifiedApiName.contains('__')) continue;
            String flags = bit(e.IsCustomizable) + bit(e.IsApexTriggerable) + bit(e.IsTriggerable) + bit(e.IsQueryable) + bit(e.IsSearchable) + bit(e.IsIdEnabled) + bit(e.IsFeedEnabled) + bit(e.IsEverCreatable) + bit(e.IsEverUpdatable) + bit(e.IsEverDeletable);
            System.debug(String.join(new List<String>{ e.QualifiedApiName, e.Label, e.PluralLabel, String.valueOf(e.KeyPrefix), flags, e.InternalSharingModel, e.ExternalSharingModel, e.PublisherId }, '|'));
        }
    }
    static String bit(Boolean b) { return b ? '1' : '0'; }
}
