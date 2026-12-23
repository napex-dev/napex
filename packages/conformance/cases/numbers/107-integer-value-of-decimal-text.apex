// Integer.valueOf of text with a fraction: through a String parameter and through an Object.
List<String> texts = new List<String>{ '123.00', '1.9', '-1.9', ' 12', '1e3', '12abc', '.5', '5.' };
for (String s : texts) {
    try {
        System.debug('string [' + s + '] ' + Integer.valueOf(s));
    } catch (Exception e) {
        System.debug('string [' + s + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        Object o = s;
        System.debug('object [' + s + '] ' + Integer.valueOf(o));
    } catch (Exception e) {
        System.debug('object [' + s + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
    try {
        System.debug('long [' + s + '] ' + Long.valueOf(s));
    } catch (Exception e) {
        System.debug('long [' + s + '] ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
