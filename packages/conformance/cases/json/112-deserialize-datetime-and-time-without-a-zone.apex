// JSON.deserialize of a Datetime or Time written without a zone, by a user whose time zone is not GMT.
// The recording org's user is in America/Los_Angeles; no line may depend on the zone, so a Time is compared with the user's local 1970-01-01.
System.debug(UserInfo.getTimeZone().getOffset(Datetime.newInstanceGmt(2026, 9, 22, 12, 0, 0)) != 0);
for (String s : new List<String>{ '2026-09-22T00:00:00.000', '2026-09-22T13:05:07', '2026-01-15T00:00:00.5', '2026-09-22T13:05:07+02:00', '2026-09-22T13:05:07-0700', '2026-09-22T13:05', '2026-09-22T13', '2026-09-22T', '2026-09-22T25:00:00', '2026-13-01T00:00:00', '2026-09-22T00:00:00.000 ', '2026-09-22T00:00:00.1234', '2026-9-2T1:2:3', '2026-03-08T02:30:00', '2026-11-01T01:30:00', '2026-09-22T13Z', '2026-09-22T13:05Z', '2026-09-22T13+02:00', '2026-09-22T13:', '2026-09-22TZ', '2026-09-22T13:05:60', '2026-09-22T13:60', '2026-02-30T00:00:00', '2026-09-22T13:05:07,5', '2026-09-22T13:05:07+02' }) {
    try {
        Datetime d = (Datetime) JSON.deserialize('"' + s + '"', Datetime.class);
        System.debug('[' + s + '] ' + JSON.serialize(d));
    } catch (Exception e) {
        System.debug('[' + s + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
Time localTime = Datetime.newInstance(Date.newInstance(1970, 1, 1), Time.newInstance(13, 5, 7, 0)).timeGmt();
Time gmtTime = Time.newInstance(13, 5, 7, 0);
for (String s : new List<String>{ '13:05:07', '13:05:07Z', '2026-09-22T13:05:07' }) {
    try {
        Time t = (Time) JSON.deserialize('"' + s + '"', Time.class);
        System.debug('time [' + s + '] ' + (t == localTime) + ' ' + (t == gmtTime));
    } catch (Exception e) {
        System.debug('time [' + s + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
for (String s : new List<String>{ '2026-09-22T00:00:00.000', '2026-09-22T23:00:00Z', '2026-09-22 00:00:00' }) {
    try {
        Date d = (Date) JSON.deserialize('"' + s + '"', Date.class);
        System.debug('date [' + s + '] ' + d);
    } catch (Exception e) {
        System.debug('date [' + s + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
Object o = JSON.deserialize('{"CreatedDate":"2026-09-22T13:05:07.000"}', Contact.class);
System.debug(JSON.serialize(((Contact) o).CreatedDate));
