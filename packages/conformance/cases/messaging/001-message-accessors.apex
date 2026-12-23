Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
System.debug('A ' + m.getToAddresses() + ' ' + m.getSubject() + ' ' + m.getPlainTextBody() + ' ' + m.getHtmlBody());
System.debug('B ' + m.getSaveAsActivity() + ' ' + m.getUseSignature() + ' ' + m.getBccSender());
System.debug('C ' + m.getCcAddresses() + ' ' + m.getBccAddresses() + ' ' + m.getReplyTo() + ' ' + m.getOrgWideEmailAddressId() + ' ' + m.getTargetObjectId() + ' ' + m.getWhatId() + ' ' + m.getTemplateId());
m.setToAddresses(new List<String>{ 'a@example.invalid', 'b@example.invalid' });
m.setCcAddresses(new List<String>{ 'c@example.invalid' });
m.setBccAddresses(new List<String>{ 'd@example.invalid' });
m.setSubject('Hej');
m.setPlainTextBody('plain');
m.setHtmlBody('<b>html</b>');
m.setReplyTo('r@example.invalid');
m.setSenderDisplayName('Sandbar');
m.setSaveAsActivity(false);
m.setUseSignature(false);
m.setBccSender(true);
m.setCharset('UTF-8');
System.debug('D ' + m.getToAddresses() + ' ' + m.getCcAddresses() + ' ' + m.getBccAddresses() + ' ' + m.getSubject() + ' ' + m.getPlainTextBody() + ' ' + m.getHtmlBody());
System.debug('E ' + m.getReplyTo() + ' ' + m.getSenderDisplayName() + ' ' + m.getSaveAsActivity() + ' ' + m.getUseSignature() + ' ' + m.getBccSender() + ' ' + m.getCharset());
Id uid = '005000000000001AAA';
m.setTargetObjectId(uid);
m.setWhatId(uid);
System.debug('F ' + (m.getTargetObjectId() == uid) + ' ' + (m.getWhatId() == uid));
List<String> to = new List<String>{ 'x@example.invalid' };
m.setToAddresses(to);
to.add('y@example.invalid');
System.debug('G ' + m.getToAddresses());
try { m.setToAddresses(null); System.debug('H ' + m.getToAddresses()); } catch (Exception e) { System.debug('H ' + e.getTypeName() + ' ' + e.getMessage()); }
try { m.setSubject(null); System.debug('I ' + m.getSubject()); } catch (Exception e) { System.debug('I ' + e.getTypeName() + ' ' + e.getMessage()); }
try { m.setOrgWideEmailAddressId(uid); System.debug('J ok'); } catch (Exception e) { System.debug('J ' + e.getTypeName() + ' ' + e.getMessage()); }
try { m.setTargetObjectId(null); System.debug('K ' + m.getTargetObjectId()); } catch (Exception e) { System.debug('K ' + e.getTypeName() + ' ' + e.getMessage()); }
