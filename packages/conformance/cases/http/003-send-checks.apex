HttpRequest r = new HttpRequest();
r.setEndpoint('callout:Sb_Demo/x');
r.setMethod('GET');
try { new Http().send(null); System.debug('B sent'); } catch (Exception e) { System.debug('B ' + e.getTypeName() + ' ' + e.getMessage()); }
HttpRequest q = new HttpRequest();
try { new Http().send(q); System.debug('C sent'); } catch (Exception e) { System.debug('C ' + e.getTypeName() + ' ' + e.getMessage()); }
insert new Account(Name = 'x');
try { new Http().send(r); System.debug('D sent'); } catch (Exception e) { System.debug('D ' + e.getTypeName() + ' ' + e.getMessage()); }
try { new Http().send(q); System.debug('E sent'); } catch (Exception e) { System.debug('E ' + e.getTypeName() + ' ' + e.getMessage()); }
