// What Auth.JWT.setValidityLength says for a null length.
Integer seconds;
Auth.JWT jwt = new Auth.JWT();
try { jwt.setValidityLength(seconds); System.debug('set'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug(jwt.getValidityLength());
try { Map<String, Object> claims = (Map<String, Object>) JSON.deserializeUntyped(jwt.toJSONString()); System.debug((Long) claims.get('exp') - (Long) claims.get('iat')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
