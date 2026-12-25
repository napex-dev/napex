// SObject.put of a value of each kind into a field of each kind of type: what is stored, and what is refused with which message. Skipped, as Gaps: an
// Id-like String where the refusal names its declared type (String or Id), and a Date into a Datetime field (case sobjects/202).
Set<String> idLike = new Set<String>{ 'BusinessHours.MondayStartTime', 'Attachment.Body', 'ContentVersion.VersionData', 'Sb_Place__c.Geo__Latitude__s', 'Opportunity.CloseDate', 'Task.ReminderDateTime', 'Account.AnnualRevenue', 'Account.NumberOfEmployees', 'Task.IsReminderSet' };
List<Object> values = new List<Object>{
    'text', 'a@b.co', '001000000000001', '001000000000001AAA', 5, 5000000000L, 1.5, Double.valueOf('2.5'), true,
    Date.newInstance(2024, 1, 2), Datetime.newInstanceGmt(2024, 1, 2, 3, 4, 5), Time.newInstance(1, 2, 3, 0), Blob.valueOf('blob'),
    System.Location.newInstance(1, 2), new Account(), new List<String>{ 'a' }, new Map<String, Object>(), Id.valueOf('001000000000001'),
    new Set<Integer>{ 1 }, new Object[]{ 'a' }
};
List<String> fields = new List<String>{
    'BusinessHours.MondayStartTime', 'Attachment.Body', 'ContentVersion.VersionData', 'Sb_Place__c.Geo__c', 'Sb_Place__c.Geo__Latitude__s',
    'Account.BillingAddress', 'Contact.AccountId', 'Opportunity.CloseDate', 'Task.ReminderDateTime', 'Account.Industry', 'Sb_Nest__c.Multi__c',
    'Contact.Email', 'Account.Description', 'Account.Website', 'Account.Phone', 'Account.AnnualRevenue', 'Account.NumberOfEmployees',
    'Task.IsReminderSet', 'Account.Id', 'Account.Name'
};
for (String path : fields) {
    String type = path.substringBefore('.');
    String field = path.substringAfter('.');
    List<String> out = new List<String>();
    for (Integer i = 0; i < values.size(); i++) {
        if (idLike.contains(path) && (i == 2 || i == 3 || i == 17)) continue;
        if (path == 'Task.ReminderDateTime' && i == 9) continue;
        SObject record = Schema.getGlobalDescribe().get(type).newSObject();
        try {
            record.put(field, values[i]);
            Object held = record.get(field);
            out.add(i + ' ok ' + (held instanceof Blob ? 'blob ' + ((Blob) held).size() : held instanceof Date || held instanceof Datetime ? JSON.serialize(held) : String.valueOf(held)));
        } catch (Exception e) {
            out.add(i + ' ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }
    for (String line : out) System.debug(path + ' ' + line);
}
