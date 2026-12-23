String a;
String b;
Contact c = new Contact();
for (Integer i = 0; i < 4; i++) {
    try {
        String r = i == 0 ? a + b : i == 1 ? c.MailingStreet + c.MailingCity : i == 2 ? a + 'x' : 'x' + b;
        System.debug(i + ' [' + r + ']');
    } catch (Exception e) {
        System.debug(i + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
try {
    Blob data = Blob.valueOf(c.MailingStreet + c.MailingCity + c.MailingState);
    System.debug('blob ' + data.size());
} catch (Exception e) {
    System.debug('blob ' + e.getTypeName() + ': ' + e.getMessage());
}
