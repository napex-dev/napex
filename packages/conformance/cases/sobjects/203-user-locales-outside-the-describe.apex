// Locales a user takes that the describe of LocaleSidKey does not list: a language code alone, and which of them are refused. Custom objects a queue may serve.
Savepoint sp = Database.setSavepoint();
Id me = UserInfo.getUserId();
for (String value : new List<String>{ 'af', 'sq', 'am', 'ar', 'hy', 'az', 'bn', 'eu', 'be', 'bs', 'bg', 'my', 'ca', 'hr', 'cs', 'dz', 'et', 'ka', 'el', 'gu', 'ht', 'haw', 'iw', 'he', 'hi', 'hmn', 'hu', 'is', 'in', 'id', 'ga', 'kl', 'kn', 'kk', 'km', 'ky', 'lo', 'lv', 'lt', 'lu', 'lb', 'mk', 'ms', 'ml', 'mt', 'mr', 'sh', 'ne', 'ps', 'pl', 'pa', 'ro', 'rm', 'rn', 'sm', 'sr', 'sk', 'sl', 'so', 'sw', 'tl', 'tg', 'ta', 'te', 'mi', 'ti', 'tr', 'uk', 'ur', 'uz', 'vi', 'cy', 'xh', 'ji', 'yi', 'yo', 'zu', 'zh_CN_PINYIN', 'es_mx' }) {
    Database.SaveResult r = Database.update(new User(Id = me, LocaleSidKey = value), false);
    System.debug('locale ' + value + ' ' + (r.isSuccess() ? 'saved' : String.valueOf(r.getErrors()[0].getStatusCode())));
}
Database.rollback(sp);
Group queue = new Group(Name = 'Sb Custom Queue', Type = 'Queue');
insert queue;
for (String type : new List<String>{ 'Sb_Hier__c', 'Sb_List__c', 'Sb_Nest__c', 'Sb_Private__c' }) {
    Database.SaveResult r = Database.insert(new QueueSobject(QueueId = queue.Id, SobjectType = type), false);
    System.debug('queue custom ' + type + ' ' + (r.isSuccess() ? 'saved' : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage()));
}
delete queue;
