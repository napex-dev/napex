// Datetime.valueOf and valueOfGmt of text with a fraction of a second or other trailing text.
for (String s : new List<String>{ '2026-12-20 02:04:18.984', '2026-12-20 02:04:18.9', '2026-12-20 02:04:18Z', '2026-12-20 02:04:18 x', '2026-12-20T02:04:18', '2026-12-20T02:04:18.984Z', '2026-12-20 02:04', ' 2026-12-20 02:04:18' }) {
    try { System.debug('[' + s + '] ' + JSON.serialize(Datetime.valueOfGmt(s))); } catch (Exception e) { System.debug('[' + s + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
    try { System.debug('local [' + s + '] ' + Datetime.valueOf(s).format('yyyy-MM-dd HH:mm:ss.SSS')); } catch (Exception e) { System.debug('local [' + s + '] ' + e.getTypeName() + ': ' + e.getMessage()); }
}
try { System.debug(Date.valueOf('2026-12-20 02:04:18.984')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
