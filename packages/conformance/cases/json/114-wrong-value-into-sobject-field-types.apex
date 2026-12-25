// JSON.deserialize of a value of each JSON kind into an SObject field of each kind of type: what is stored, and what is refused. The forms not listed for a field stop with a Gap.
List<String> values = new List<String>{ '"text"', '"001000000000001"', '5', '1.5', 'true', '{}', '[]', '"2024-01-02"', '"2024-01-02T03:04:05.000Z"', '"01:02:03.000Z"', '""', '{"latitude":1,"longitude":2}' };
Map<String, List<Integer>> fields = new Map<String, List<Integer>>{
    'BusinessHours.MondayStartTime' => new List<Integer>{ 9 },
    'Contact.AccountId' => new List<Integer>{ 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 },
    'Opportunity.CloseDate' => new List<Integer>{ 7 },
    'Task.ReminderDateTime' => new List<Integer>{ 7, 8, 10 },
    'Account.Industry' => new List<Integer>{ 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 },
    'Account.NumberOfEmployees' => new List<Integer>{ 0, 1, 2, 3, 7, 8, 9, 10 },
    'Account.AnnualRevenue' => new List<Integer>{ 1, 2, 3, 10 },
    'Task.IsReminderSet' => new List<Integer>{ 4, 10 }
};
for (String path : new List<String>(fields.keySet())) {
    String sobjectName = path.substringBefore('.');
    String field = path.substringAfter('.');
    Type t = Type.forName(sobjectName);
    for (Integer i : fields.get(path)) {
        try {
            SObject record = (SObject) JSON.deserialize('{"' + field + '":' + values[i] + '}', t);
            Object held = record.get(field);
            System.debug(path + ' ' + i + ' ok ' + (held instanceof Date || held instanceof Datetime || held instanceof Time ? JSON.serialize(held) : String.valueOf(held)));
        } catch (Exception e) {
            System.debug(path + ' ' + i + ' ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }
}
