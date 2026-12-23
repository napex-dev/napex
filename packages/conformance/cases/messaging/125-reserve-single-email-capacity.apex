// Messaging.reserveSingleEmailCapacity: what is reserved adds up against what the org has left of its single emails (the org's own use varies, so the counts are relative to it).
System.OrgLimit single = OrgLimits.getMap().get('SingleEmail');
Integer left = single.getLimit() - single.getValue();
System.debug('left is positive ' + (left > 0));
List<String> log = new List<String>();
Integer reserved = 0;
for (Integer step : new List<Integer>{ left - 3, 1, 1, 1, 1, 0, -1, 1, 1 }) {
    String outcome;
    try {
        Messaging.reserveSingleEmailCapacity(step);
        outcome = 'ok';
        reserved += step;
    } catch (Exception e) {
        outcome = e.getTypeName() + ' ' + e.getMessage();
    }
    log.add((left - reserved) + ' left after asking for ' + (step == left - 3 ? 'all but 3' : String.valueOf(step)) + ': ' + outcome);
}
for (String line : log) { System.debug(line); }
System.debug('value unchanged ' + (OrgLimits.getMap().get('SingleEmail').getValue() == single.getValue()));
System.debug('limits emails ' + Limits.getEmailInvocations());
