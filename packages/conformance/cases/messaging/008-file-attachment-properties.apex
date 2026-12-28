// Messaging.EmailFileAttachment: the values of a new one, what its setters and properties keep, nulls, its text form and equality.
Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
System.debug('A body=' + a.body + ' filename=' + a.filename + ' contenttype=' + a.contenttype + ' inline=' + a.inline + ' id=' + a.id);
System.debug('B ' + String.valueOf(a));
a.setFileName('hej.txt');
a.setContentType('text/plain');
a.setBody(Blob.valueOf('hello'));
a.setInline(true);
System.debug('C ' + a.body.toString() + ' ' + a.filename + ' ' + a.contenttype + ' ' + a.inline + ' ' + a.id);
a.setFileName(null);
a.setContentType(null);
a.setBody(null);
System.debug('E ' + a.body + ' ' + a.filename + ' ' + a.contenttype);
try { a.setInline(null); System.debug('F ' + a.inline); } catch (Exception e) { System.debug('F ' + e.getTypeName() + ': ' + e.getMessage()); }
a.filename = 'p.pdf';
a.contenttype = 'application/pdf';
a.body = Blob.valueOf('pdf');
a.inline = false;
System.debug('G ' + a.body.toString() + ' ' + a.filename + ' ' + a.contenttype + ' ' + a.inline);
try { a.inline = null; System.debug('H ' + a.inline); } catch (Exception e) { System.debug('H ' + e.getTypeName() + ': ' + e.getMessage()); }
a.filename = '';
a.contenttype = '';
System.debug('I [' + a.filename + '] [' + a.contenttype + ']');
Messaging.EmailFileAttachment x = new Messaging.EmailFileAttachment();
Messaging.EmailFileAttachment y = new Messaging.EmailFileAttachment();
System.debug('J ' + (x == y) + ' ' + x.equals(y));
x.setFileName('same');
y.setFileName('same');
System.debug('K ' + (x == y) + ' ' + new Set<Messaging.EmailFileAttachment>{ x, y }.size());
Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
try { m.setFileAttachments(null); System.debug('L ok'); } catch (Exception e) { System.debug('L ' + e.getTypeName() + ': ' + e.getMessage()); }
try { m.setFileAttachments(new List<Messaging.EmailFileAttachment>()); System.debug('M ok'); } catch (Exception e) { System.debug('M ' + e.getTypeName() + ': ' + e.getMessage()); }
try { m.setFileAttachments(new List<Messaging.EmailFileAttachment>{ null }); System.debug('N ok'); } catch (Exception e) { System.debug('N ' + e.getTypeName() + ': ' + e.getMessage()); }
