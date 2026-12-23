try { Messaging.sendEmail(null, false); System.debug('A sent'); } catch (Exception e) { System.debug('A ' + e.getTypeName() + ' ' + e.getMessage()); }
List<Messaging.SingleEmailMessage> empty = new List<Messaging.SingleEmailMessage>();
Boolean flag = null;
try { Messaging.sendEmail(empty, flag); System.debug('B ' + Limits.getEmailInvocations()); } catch (Exception e) { System.debug('B ' + e.getTypeName() + ' ' + e.getMessage()); }
List<Messaging.SingleEmailMessage> withNull = new List<Messaging.SingleEmailMessage>{ new Messaging.SingleEmailMessage(), null };
try { Messaging.sendEmail(withNull, false); System.debug('C sent'); } catch (Exception e) { System.debug('C ' + e.getTypeName() + ' ' + e.getMessage()); }
System.debug('D ' + Limits.getEmailInvocations());
Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
try { m.setCcAddresses(null); System.debug('E ' + m.getCcAddresses()); } catch (Exception e) { System.debug('E ' + e.getTypeName() + ' ' + e.getMessage()); }
try { m.setPlainTextBody(null); System.debug('F ' + m.getPlainTextBody()); } catch (Exception e) { System.debug('F ' + e.getTypeName() + ' ' + e.getMessage()); }
try { m.setSaveAsActivity(null); System.debug('G ' + m.getSaveAsActivity()); } catch (Exception e) { System.debug('G ' + e.getTypeName() + ' ' + e.getMessage()); }
try { m.setWhatId(null); System.debug('H ' + m.getWhatId()); } catch (Exception e) { System.debug('H ' + e.getTypeName() + ' ' + e.getMessage()); }
try { m.setOrgWideEmailAddressId(null); System.debug('I ' + m.getOrgWideEmailAddressId()); } catch (Exception e) { System.debug('I ' + e.getTypeName() + ' ' + e.getMessage()); }
try { m.setToAddresses(new List<String>{ null }); System.debug('J ' + m.getToAddresses()); } catch (Exception e) { System.debug('J ' + e.getTypeName() + ' ' + e.getMessage()); }
