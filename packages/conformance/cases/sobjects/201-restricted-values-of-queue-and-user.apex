// Values a save takes for QueueSobject.SobjectType and for a user's locale, language and time zone, listed in the describe or not, and what it says to the rest.
Savepoint sp = Database.setSavepoint();
Group queue = new Group(Name = 'Sb Restricted Queue', Type = 'Queue');
insert queue;
for (String type : new List<String>{ 'Lead', 'lead', 'Case', 'Sb_Parent__c', 'sb_parent__c', 'Account', 'Contact', 'Sb_Event__e', 'Sb_Setting__mdt', 'Nonsense__c', 'User' }) {
    Database.SaveResult r = Database.insert(new QueueSobject(QueueId = queue.Id, SobjectType = type), false);
    System.debug('queue ' + type + ' ' + (r.isSuccess() ? 'saved ' + [SELECT SobjectType FROM QueueSobject WHERE Id = :r.getId()].SobjectType : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
}
Id me = UserInfo.getUserId();
Map<String, List<String>> tries = new Map<String, List<String>>{
    'LocaleSidKey' => new List<String>{ 'en_US', 'EN_us', 'es', 'ES', 'en', 'de', 'fr', 'it', 'pt', 'nl', 'da', 'sv', 'no', 'fi', 'ja', 'ko', 'zh', 'ru', 'th', 'xx_XX', 'es_XX', 'Nonsense' },
    'LanguageLocaleKey' => new List<String>{ 'es', 'ES', 'da_DK', 'en_GB', 'en_AU', 'fr_CA', 'de_AT', 'en', 'xx', 'Nonsense' },
    'TimeZoneSidKey' => new List<String>{ 'Europe/Copenhagen', 'europe/copenhagen', 'UTC', 'Etc/GMT', 'US/Pacific', 'Europe/Kiev', 'Europe/Nowhere', 'Nonsense' }
};
for (String field : new List<String>{ 'LocaleSidKey', 'LanguageLocaleKey', 'TimeZoneSidKey' }) {
    for (String value : tries.get(field)) {
        Savepoint each = Database.setSavepoint();
        User u = new User(Id = me);
        u.put(field, value);
        Database.SaveResult r = Database.update(u, false);
        System.debug(field + ' ' + value + ' ' + (r.isSuccess() ? 'saved ' + Database.query('SELECT ' + field + ' FROM User WHERE Id = :me')[0].get(field) : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
        Database.rollback(each);
    }
}
Database.rollback(sp);
