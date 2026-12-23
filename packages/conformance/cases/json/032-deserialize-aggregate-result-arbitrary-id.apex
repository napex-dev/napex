List<String> out = new List<String>();
try {
    List<AggregateResult> r = (List<AggregateResult>) JSON.deserialize('[{"Id":"abc:def"},{"Id":"x"}]', List<AggregateResult>.class);
    out.add('size ' + r.size() + ' id0 ' + r[0].get('Id') + ' id1 ' + r[1].get('Id'));
    Map<String, SObject> m = new Map<String, SObject>(r);
    out.add('keys ' + m.keySet());
} catch (Exception e) {
    out.add('arbitrary ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    List<AggregateResult> r = (List<AggregateResult>) JSON.deserialize('[{"Id":""}]', List<AggregateResult>.class);
    out.add('empty string id ' + r[0].get('Id') + ' keys ' + new Map<String, SObject>(r).keySet());
} catch (Exception e) {
    out.add('empty string id ' + e.getTypeName() + ' ' + e.getMessage());
}
try {
    List<AggregateResult> r = (List<AggregateResult>) JSON.deserialize('[{"Id":"dup"},{"Id":"dup"}]', List<AggregateResult>.class);
    out.add('duplicate keys ' + new Map<String, SObject>(r).keySet());
} catch (Exception e) {
    out.add('duplicate keys ' + e.getTypeName() + ' ' + e.getMessage());
}
List<AggregateResult> e = (List<AggregateResult>) JSON.deserialize('[]', List<AggregateResult>.class);
out.add('empty ' + e.size() + ' ' + new Map<String, SObject>(e).keySet());
List<AggregateResult> v = (List<AggregateResult>) JSON.deserialize('[{"Id":"001000000000001AAA"}]', List<AggregateResult>.class);
out.add('valid ' + new Map<String, SObject>(v).keySet());
try {
    AggregateResult one = (AggregateResult) JSON.deserialize('{"Id":"abc:def","expr0":3}', AggregateResult.class);
    out.add('single ' + one.get('Id') + ' expr0 ' + one.get('expr0'));
} catch (Exception ex) {
    out.add('single ' + ex.getTypeName() + ' ' + ex.getMessage());
}
try {
    Account a = (Account) JSON.deserialize('{"Id":"abc:def"}', Account.class);
    out.add('account arbitrary ' + a.Id);
} catch (Exception ex) {
    out.add('account arbitrary ' + ex.getTypeName() + ' ' + ex.getMessage());
}
for (String s : out) System.debug(s);
