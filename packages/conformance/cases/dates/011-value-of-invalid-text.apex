// Date.valueOf, Datetime.valueOf and Datetime.valueOfGmt of text that is not a date: the exception and its message (a result of Datetime.valueOf is shown as accepted only, as it depends on the user's time zone).
for (String text : new List<String>{ 'Updated Value', '', '2020-13-01', '2020-02-30', '2020-1-2', '2020-01-02 25:00:00', '2020-01-02' }) {
    try { System.debug('date [' + text + '] ' + Date.valueOf(text)); } catch (Exception e) { System.debug('date [' + text + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { Datetime.valueOf(text); System.debug('datetime [' + text + '] accepted'); } catch (Exception e) { System.debug('datetime [' + text + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('gmt [' + text + '] ' + Datetime.valueOfGmt(text)); } catch (Exception e) { System.debug('gmt [' + text + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
}
